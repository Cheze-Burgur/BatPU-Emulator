const MAX_PROGRAM_INSTRUCTIONS = 1024;
const OPCODES = Object.freeze({
    NOP: 0,
    HLT: 1,

    ADD: 2,
    SUB: 3,
    NOR: 4,
    AND: 5,
    XOR: 6,
    RSH: 7,

    LDI: 8,
    ADI: 9,

    JMP: 10,
    BRH: 11,
    CAL: 12,
    RET: 13,

    LOD: 14,
    STR: 15
});
const PSEUDOINSTRUCTIONS = Object.freeze({
    CMP: {
        operandCount: 2,
        registers: [0, 1],
        expand: args => ["SUB", args[0], args[1], "r0"]
    },

    MOV: {
        operandCount: 2,
        registers: [0, 1],
        expand: args => ["ADD", args[0], "r0", args[1]]
    },

    LSH: {
        operandCount: 2,
        registers: [0, 1],
        expand: args => ["ADD", args[0], args[0], args[1]]
    },

    INC: {
        operandCount: 1,
        registers: [0],
        expand: args => ["ADI", args[0], "1"]
    },

    DEC: {
        operandCount: 1,
        registers: [0],
        expand: args => ["ADI", args[0], "-1"]
    },

    NOT: {
        operandCount: 2,
        registers: [0, 1],
        expand: args => ["NOR", args[0], "r0", args[1]]
    },

    NEG: {
        operandCount: 2,
        registers: [0, 1],
        expand: args => ["SUB", "r0", args[0], args[1]]
    }
});
const BRANCH_CONDITIONS = Object.freeze({
    // Zero
    "0": 0,
    "Z": 0,
    "ZERO": 0,
    "EQ": 0,
    "=": 0,

    // Not zero
    "!0": 1,
    "!Z": 1,
    "NZ": 1,
    "!ZERO": 1,
    "NZERO": 1,
    "NOTZERO": 1,
    "NE": 1,
    "!=": 1,

    // Carry
    "C": 2,
    "CARRY": 2,
    "GE": 2,
    ">=": 2,

    // Not carry
    "!C": 3,
    "NC": 3,
    "!CARRY": 3,
    "NCARRY": 3,
    "NOTCARRY": 3,
    "LT": 3,
    "<": 3
});
const IO_SYMBOLS = Object.freeze({
    pixel_x: 240,
    pixel_y: 241,
    draw_pixel: 242,
    clear_pixel: 243,
    load_pixel: 244,
    buffer_screen: 245,
    clear_screen_buffer: 246,
    write_char: 247,
    buffer_chars: 248,
    clear_chars_buffer: 249,
    show_number: 250,
    clear_number: 251,
    signed_mode: 252,
    unsigned_mode: 253,
    rng: 254,
    controller_input: 255
});
const CHARACTER_LITERALS = Object.freeze({
    " ": 0,
    ...Object.fromEntries([..."abcdefghijklmnopqrstuvwxyz"].map((character, index) => [character, index + 1])),
    ".": 27,
    "!": 28,
    "?": 29
});

export default class Assembler {

    static assemble(source) {
        return this.assembleWithDiagnostics(source).program;
    }

    static assembleWithDiagnostics(source) {
        const program = [];
        const problems = [];
        const symbols = new Map();
        const instructionLines = [];
        let programCounter = 0;

        source
            .split("\n")
            .forEach((rawLine, index) => {
                const lineText = rawLine.split(";")[0].trim().split("#")[0].trim().split("//")[0].trim();

                if (!lineText) return;

                const parts =
                    lineText.match(/"(?:[^"]*)"|'(?:[^']*)'|\S+/g) ?? [];
                const firstWord = parts[0].toLowerCase();

                if (firstWord === "define") {
                    if (parts.length !== 3) {
                        problems.push({
                            type: "error",
                            message: "DEFINE requires a name and a numeric value",
                            line: index + 1
                        });
                        return;
                    }

                    const name = parts[1].toLowerCase();
                    const value = this.parseImmediate(parts[2]);
                    if (
                        !/^[a-z_][a-z0-9_]*$/i.test(parts[1]) ||
                        !Number.isInteger(value)
                    ) {
                        problems.push({
                            type: "error",
                            message: "DEFINE requires a valid name and an integer value",
                            line: index + 1
                        });
                        return;
                    }

                    if (symbols.has(name)) {
                        problems.push({
                            type: "error",
                            message: `Duplicate definition "${parts[1]}"`,
                            line: index + 1
                        });
                        return;
                    }

                    symbols.set(name, value);
                    return;
                }

                let instructionParts = parts;
                if (firstWord.startsWith(".")) {
                    if (!/^\.[a-z_][a-z0-9_]*$/i.test(parts[0])) {
                        problems.push({
                            type: "error",
                            message: `Invalid label "${parts[0]}"`,
                            line: index + 1
                        });
                        return;
                    }

                    const name = parts[0].toLowerCase();
                    if (symbols.has(name)) {
                        problems.push({
                            type: "error",
                            message: `Duplicate label "${parts[0]}"`,
                            line: index + 1
                        });
                        return;
                    }

                    symbols.set(name, programCounter);
                    instructionParts = parts.slice(1);
                    if (instructionParts.length === 0) return;
                }

                instructionLines.push({
                    text: instructionParts.join(" "),
                    line: index + 1
                });
                programCounter++;
            });

        for (const { text, line } of instructionLines) {
            const instruction = this.resolveSymbolArguments(
                this.decodeInstruction(text, line),
                symbols
            );
            let instructionsToValidate = [instruction];

            // Expand pseudos
            if (Object.hasOwn(PSEUDOINSTRUCTIONS, instruction.op)) {
                const pseudoProblems = this.validatePseudoinstruction(instruction);
                problems.push(...pseudoProblems);
                if (pseudoProblems.some(problem => problem.type === "error")) continue;

                const pseudo = PSEUDOINSTRUCTIONS[instruction.op];
                const expanded = pseudo.expand(instruction.args);

                instructionsToValidate = [
                    new Instruction(
                        expanded[0],
                        expanded.slice(1),
                        instruction.line
                    )
                ];
            }

            // Validate real instructions
            for (const expandedInstruction of instructionsToValidate) {
                const lineProblems =
                    this.validateInstruction(expandedInstruction);

                problems.push(...lineProblems);

                if (lineProblems.some(problem => problem.type === "error")) {
                    continue;
                }

                program.push(expandedInstruction);
            }
        }

        const hasAssemblyErrors = problems.some(problem => problem.type === "error");

        if (!hasAssemblyErrors) {
            problems.push(...this.validateProgram(program));
        }

        return { program, problems };
    }

    static resolveSymbolArguments(instruction, symbols) {
        const registerIndices = new Set();
        const immediateIndices = new Set();
        let conditionIndex = -1;

        if (Object.hasOwn(PSEUDOINSTRUCTIONS, instruction.op)) {
            PSEUDOINSTRUCTIONS[instruction.op].registers.forEach(index =>
                registerIndices.add(index)
            );
        } else {
            switch (instruction.op) {
                case "ADD":
                case "SUB":
                case "NOR":
                case "AND":
                case "XOR":
                    [0, 1, 2].forEach(index => registerIndices.add(index));
                    break;
                case "RSH":
                    [0, 1].forEach(index => registerIndices.add(index));
                    break;
                case "LDI":
                case "ADI":
                    registerIndices.add(0);
                    immediateIndices.add(1);
                    break;
                case "JMP":
                case "CAL":
                    immediateIndices.add(0);
                    break;
                case "BRH":
                    conditionIndex = 0;
                    immediateIndices.add(1);
                    break;
                case "LOD":
                case "STR":
                    registerIndices.add(0);
                    registerIndices.add(1);
                    immediateIndices.add(2);
                    break;
            }
        }

        const args = instruction.args.map((argument, index) => {
            const name = argument.toLowerCase();
            if (!symbols.has(name)) {
                if (index === conditionIndex && this.isBranchCondition(argument)) {
                    return ["Z", "!Z", "C", "!C"][BRANCH_CONDITIONS[argument.toUpperCase()]];
                }

                return argument;
            }

            const value = symbols.get(name);
            if (registerIndices.has(index)) return `r${value}`;
            if (index === conditionIndex) {
                return ["Z", "!Z", "C", "!C"][value] ?? String(value);
            }
            if (immediateIndices.has(index)) return String(value);
            return argument;
        });

        return new Instruction(instruction.op, args, instruction.line);
    }

    static decodeInstruction(line, lineNumber) {

        const parts = line.match(/"(?:[^"]*)"|'(?:[^']*)'|\S+/g) ?? [];
        return new Instruction(parts[0].toUpperCase(), parts.slice(1), lineNumber);

    }

    static validateInstruction(instruction) {

        const problems = [];
        const { op, args = [], line } = instruction;
        const addError = message => {
            problems.push({ type: "error", message, line });
        };
        const addCountError = (validCounts, message) => {
            if (!validCounts.includes(args.length)) addError(message);
        };
        const addRegisterError = (index, label) => {
            if (index < args.length && !this.isRegister(args[index])) {
                addError(`${label} must be a valid register`);
            }
        };
        const addRangeProblem = (label, value, min, max) => {
            const parsed = this.parseValue(value);
            if (parsed < min || parsed > max) {
                addError(`${label} must be between ${min} and ${max}`);
            }
        };
        const addImmediateError = (index, label, min, max) => {
            if (index >= args.length) return;

            if (!this.isImmediateArg(args[index])) {
                addError(`${label} must be an immediate value`);
                return;
            }

            addRangeProblem(label, args[index], min, max);
        };

        if (!this.isValidOpcode(op)) {
            addError(`Unknown opcode "${op}"`);
            return problems;
        }

        switch (op) {
            case "NOP":
            case "HLT":
                if (args.length !== 0) {
                    problems.push({
                        type: "warning",
                        message: `${op} does not take operands`,
                        line
                    });
                }
                break;

            case "ADD":
            case "SUB":
            case "NOR":
            case "AND":
            case "XOR":
                addCountError([3], `${op} requires 3 operands`);

                [0, 1, 2].forEach(index =>
                    addRegisterError(index, `Operand ${index + 1}`)
                );
                break;

            case "RSH":
                addCountError([2], `${op} requires 2 operands`);

                [0, 1].forEach(index =>
                    addRegisterError(index, `Operand ${index + 1}`)
                );
                break;

            case "LDI":
            case "ADI":
                addCountError([2], `${op} requires 2 operands`);

                addRegisterError(0, "Destination operand");
                addImmediateError(1, `${op} immediate value`, -128, 255);
                break;

            case "JMP":
            case "CAL":
                addCountError([1], `${op} requires one immediate address`);

                addImmediateError(0, `${op} address`, 0, 1023);
                break;

            case "BRH":
                addCountError([2], `${op} requires a condition and an address`);

                if (args.length > 0 && !this.isBranchCondition(args[0])) {
                    addError("Invalid BRH condition. See the Branching and Subroutines section of the help menu for a list of valid conditions");
                }

                addImmediateError(1, "BRH address", 0, 1023);
                break;

            case "RET":
                if (args.length !== 0) {
                    problems.push({
                        type: "error",
                        message: `RET does not take operands`,
                        line
                    });
                }
                break;

            case "LOD":
            case "STR":
                addCountError([2, 3], `${op} requires 2 or 3 operands`);

                addRegisterError(0, `${op} pointer operand`);
                addRegisterError(1, `${op} data operand`);
                addImmediateError(2, `${op} offset`, -8, 7);
                break;
        }

        return problems;
    }

    static validatePseudoinstruction(instruction) {
        const problems = [];
        const { op, args, line } = instruction;
        const pseudo = PSEUDOINSTRUCTIONS[op];

        const addError = message => {
            problems.push({
                type: "error",
                message,
                line
            });
        };

        if (args.length !== pseudo.operandCount) {
            addError(
                `${op} requires ${pseudo.operandCount} operand${pseudo.operandCount === 1 ? "" : "s"}`
            );
        }

        for (const index of pseudo.registers) {
            if (index >= args.length) continue;

            if (!this.isRegister(args[index])) {
                addError(
                    `Operand ${index + 1} must be a valid register`
                );
            }
        }

        return problems;
    }

    static validateProgram(program) {

        const problems = [];

        if (program.length > MAX_PROGRAM_INSTRUCTIONS) {
            problems.push({
                type: "error",
                message: `Program exceeds the ${MAX_PROGRAM_INSTRUCTIONS}-instruction limit`,
                line: program[MAX_PROGRAM_INSTRUCTIONS].line
            });
        }

        for (const instruction of program) {
            let targetArgumentIndex;
            if (instruction.op === "JMP" || instruction.op === "CAL") targetArgumentIndex = 0;
            else if (instruction.op === "BRH") targetArgumentIndex = 1;
            else continue;

            const target = this.parseValue(instruction.args[targetArgumentIndex]);
            if (target >= program.length) {
                problems.push({
                    type: "warning",
                    message: `${instruction.op} target ${target} is outside the program`,
                    line: instruction.line
                });
            }
        }

        problems.push(...this.findUnreachableInstructions(program));
        return problems;

    }

    static isValidOpcode(op) {

        return Object.hasOwn(
            OPCODES,
            op.toUpperCase()
        );

    }

    static isRegister(value) {

        return typeof value === "string" && /^r(?:[0-9]|1[0-5])$/.test(value);

    }

    static isImmediateArg(value) {

        if (typeof value !== "string") return false;

        const parsed = this.parseValue(value);
        return Number.isInteger(parsed);

    }

    static isBranchCondition(value) {
        return Object.hasOwn(
            BRANCH_CONDITIONS,
            value.toUpperCase()
        );
    }

    static isIOSymbol(value) {
        return typeof value === "string"
            && Object.hasOwn(IO_SYMBOLS, value.toLowerCase());
    }

    static parseValue(value) {

        if (typeof value !== "string") return value;
        const normalized = value.toLowerCase();
        if (this.isIOSymbol(value)) return IO_SYMBOLS[normalized];
        return this.parseImmediate(value);

    }

    static parseImmediate(str) {

        if (typeof str !== "string") return str;

        const value = str.trim();
        if (!value) return NaN;

        // Character Literals
        const characterMatch = value.match(/^(['"])([\s\S])\1$/);
        if (characterMatch) {
            const character = characterMatch[2].toLowerCase();
            return CHARACTER_LITERALS[character] ?? NaN;
        }

        // Binary
        if (value.startsWith("0b")) {
            const bits = value.slice(2);
            if (!/^[01]+$/.test(bits)) return NaN;
            return parseInt(bits, 2);
        }

        // Hex
        if (value.startsWith("0x")) {
            const digits = value.slice(2);
            if (!/^[0-9a-fA-F]+$/.test(digits)) return NaN;
            return parseInt(digits, 16);
        }

        // Decimal
        const numeric = Number(value);
        return Number.isFinite(numeric) ? numeric : NaN;

    }

    static findUnreachableInstructions(program) {

        const reachable = new Set();
        const pending = program.length > 0 ? [0] : [];
        const enqueue = index => {
            if (
                Number.isInteger(index) &&
                index >= 0 &&
                index < program.length &&
                !reachable.has(index)
            ) pending.push(index);
        };

        while (pending.length > 0) {
            const index = pending.pop();
            if (reachable.has(index)) continue;
            reachable.add(index);

            const instruction = program[index];
            const next = index + 1;

            switch (instruction.op) {
                case "HLT":
                case "RET":
                    break;

                case "JMP":
                    enqueue(this.parseValue(instruction.args[0]));
                    break;

                case "BRH":
                    enqueue(this.parseValue(instruction.args[1]));
                    enqueue(next);
                    break;

                case "CAL":
                    enqueue(this.parseValue(instruction.args[0]));
                    enqueue(next);
                    break;

                default:
                    enqueue(next);
                    break;
            }
        }

        return program.flatMap((instruction, index) =>
            reachable.has(index)
                ? []
                : [{
                    type: "warning",
                    message: "Instruction is unreachable from the program entry",
                    line: instruction.line
                }]
        );

    }

    static encodeInstruction(instruction) {

        const { op, args } = instruction;

        const opcode = OPCODES[op];

        if (opcode === undefined) {
            throw new Error(`Cannot encode unknown opcode "${op}"`);
        }

        const register = value => Number(value.slice(1));
        const immediate = value => this.parseValue(value);

        let machineCode = opcode << 12;

        switch (op) {

            // No operands
            case "NOP":
            case "HLT":
            case "RET":
                break;


            // 3 Registers
            case "ADD":
            case "SUB":
            case "NOR":
            case "AND":
            case "XOR": {

                const rA = register(args[0]);
                const rB = register(args[1]);
                const rC = register(args[2]);

                machineCode |=
                    (rA << 8) |
                    (rB << 4) |
                    rC;

                break;
            }


            // 2 Registers
            case "RSH": {

                const rA = register(args[0]);
                const rC = register(args[1]);

                machineCode |=
                    (rA << 8) |
                    rC;

                break;
            }


            // Register and Immediate
            case "LDI":
            case "ADI": {

                const rA = register(args[0]);
                const value = immediate(args[1]);

                machineCode |=
                    (rA << 8) |
                    (value & 0xff);

                break;
            }


            // PC Address
            case "JMP":
            case "CAL": {

                const address = immediate(args[0]);

                machineCode |= address & 0x3ff;

                break;
            }


            // Condition and PC Address
            case "BRH": {

                const condition = BRANCH_CONDITIONS[args[0].toUpperCase()];

                const address = immediate(args[1]);

                if (condition === undefined) {
                    throw new Error(
                        `Cannot encode invalid branch condition "${args[0]}"`
                    );
                }

                machineCode |=
                    (condition << 10) |
                    (address & 0x3ff);

                break;
            }


            // 2 Registers and Signed Offset
            case "LOD":
            case "STR": {

                const rA = register(args[0]);
                const rB = register(args[1]);

                const offset =
                    args.length === 3
                        ? immediate(args[2])
                        : 0;

                machineCode |=
                    (rA << 8) |
                    (rB << 4) |
                    (offset & 0x0f);

                break;
            }


            default:
                throw new Error(
                    `No machine-code encoder exists for "${op}"`
                );

        }

        return machineCode;
    }

    static encodeProgram(program) {

        return program.map(instruction => {

            const machineCode =
                this.encodeInstruction(instruction);

            return machineCode
                .toString(2)
                .padStart(16, "0");

        });

    }

    static decodeMachineCode(machineCode) {

        const opcode =
            (machineCode >> 12) & 0x0f;

        const rA =
            (machineCode >> 8) & 0x0f;

        const rB =
            (machineCode >> 4) & 0x0f;

        const rC =
            machineCode & 0x0f;

        const immediate =
            machineCode & 0xff;

        const address =
            machineCode & 0x3ff;

        const condition =
            (machineCode >> 10) & 0x03;

        const opcodeEntry =
            Object.entries(OPCODES)
                .find(([, value]) => value === opcode);

        if (!opcodeEntry) {

            throw new Error(
                `Unknown opcode: ${opcode}`
            );

        }

        const op =
            opcodeEntry[0];

        switch (op) {

            case "NOP":
            case "HLT":
            case "RET":

                return op;


            case "ADD":
            case "SUB":
            case "NOR":
            case "AND":
            case "XOR":

                return `${op} r${rA} r${rB} r${rC}`;


            case "RSH":

                return `${op} r${rA} r${rC}`;


            case "LDI":
            case "ADI":

                return `${op} r${rA} ${immediate}`;


            case "JMP":
            case "CAL":

                return `${op} ${address}`;


            case "BRH": {

                const conditions = [
                    "Z",
                    "!Z",
                    "C",
                    "!C"
                ];

                return `BRH ${conditions[condition]} ${address}`;

            }


            case "LOD":
            case "STR": {

                let offset =
                    machineCode & 0x0f;

                // Convert 4-bit two's complement
                // back into a signed integer.
                if (offset >= 8) {
                    offset -= 16;
                }

                if (offset === 0) {

                    return `${op} r${rA} r${rB}`;

                }

                return `${op} r${rA} r${rB} ${offset}`;

            }


            default:

                throw new Error(
                    `Cannot decode opcode "${op}"`
                );

        }

    }

    static decodeProgram(machineCodeLines) {

        return machineCodeLines.map(line => {

            const machineCode =
                parseInt(line, 2);

            return this.decodeMachineCode(machineCode);

        });

    }

}

class Instruction {

    constructor(op, args, line = null) {

        this.op = op;
        this.args = args;
        this.line = line;

    }

}