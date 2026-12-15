/* ===== Main Documentation object and class ===== */
export class DocumentationManager {

    constructor(modal, documentation, diagramModal = modal) {

        this.modal = modal;
        this.documentation = documentation;
        this.diagramModal = diagramModal;

    }

    open(page) {

        if (page === "diagram") {
            this.diagramModal.openDiagram();
            return;
        }

        if (!this.documentation[page]) return;

        const documentation = this.documentation[page];
        this.modal.open(documentation.title, documentation.render());

    }

}

function renderDocumentation(page) {
    let html = `
        <div class="doc-page">

            <div class="doc-header">
                <h1>${page.title}</h1>
                <p>${page.description || ""}</p>
            </div>
    `;

    for (const card of page.cards || []) {
        html += `
            <div class="doc-card">

                <div class="doc-card-header">
                    <h2>${card.title}</h2>
                    ${card.badge
                ? `<span class="doc-badge">${card.badge}</span>`
                : ""
            }
                </div>
        `;

        for (const section of card.sections || []) {
            html += `
                <div class="doc-section">

                    ${section.title
                    ? `<h3>${section.title}</h3>`
                    : ""
                }

                    ${(section.blocks || [])
                    .map(renderBlock)
                    .join("")}

                </div>
            `;
        }

        html += `</div>`;
    }

    html += `</div>`;

    return html;
}

function renderBlock(block) {

    switch (block.type) {

        case "paragraph":
            return `<p>${renderInline(block.content)}</p>`;

        case "list":
            return `<ul>
                    ${block.items.map(item => `
                        <li>${renderInline(item)}</li>
                    `).join("")}
                </ul>`;

        case "code":
            return `<pre class="doc-code">${block.content}</pre>`;

        case "table":
            return `
                <table class="doc-table">
                    <thead>
                        <tr>
                            ${block.header.map(header => `
                                <th>${renderInline(header)}</th>
                            `).join("")}
                        </tr>
                    </thead>
                    <tbody>
                        ${block.rows.map(row => `
                            <tr>
                                ${row.map(cell => `
                                    <td>${renderInline(cell)}</td>
                                `).join("")}
                            </tr>
                        `).join("")}
                    </tbody>
                </table>
            `;

        default:
            return "";
    }
}

function renderInline(content = []) {
    if (!Array.isArray(content)) {
        content = [content];
    }

    return content.map(item => {
        let text = item.text ?? "";

        const styles = Array.isArray(item.style)
            ? item.style
            : item.style
                ? [item.style]
                : [];

        if (styles.includes("strong")) {
            text = `<strong>${text}</strong>`;
        }

        if (styles.includes("code")) {
            text = `<span class="code">${text}</span>`;
        }

        if (styles.includes("link")) {
            text = `
                <a
                    href="${item.href}"
                    target="_blank"
                    rel="noopener noreferrer"
                >${text}</a>
            `;
        }

        return text;
    }).join("");
}

class ChangelogManager {

    render() {
        let html = `
        <div class="doc-page">
            <div class="doc-header">
                <h1>Changelog</h1>
                <p>Updates, improvements, and changes to the emulator.</p>
            </div>
            `;

        for (const version of Changelog) {
            html += this.renderVersion(version);
        }

        html += `</div>`;

        return html;
    }

    renderVersion(version) {
        let html = `
        <div class="doc-card">
            <div class="doc-card-header">
                <h2>Version ${version.version}</h2>
                ${(version.tags || []).map(tag => `
                    <span class="doc-badge">${tag}</span>
                `).join("")}
            </div>

            <div class="doc-section">
                <h3>${version.date}</h3>
                <ul>
                    ${(version.entries || []).map(entry =>
            this.renderEntry(entry)
        ).join("")}
                </ul>
            </div>
        </div>
        `;

        return html;
    }

    renderEntry(entry) {
        // Support plain text or inline-formatted content
        let content = entry.text;

        if (typeof content === "string") {
            content = [{ text: content }];
        }

        let html = `<li>${renderInline(content)}`;

        // Render nested entries, if any
        if (entry.children?.length) {
            html += `
            <ul>
                ${entry.children.map(child =>
                this.renderEntry(child)
            ).join("")}
            </ul>
            `;
        }

        html += `</li>`;

        return html;
    }

}

export const Documentation = {

    isa: {

        title: "Instruction Set",

        render() {
            const renderInstructionCards = (instructionSet, isPseudo = false) => {
                let html = "";

                for (const [name, data] of Object.entries(instructionSet)) {
                    const category = data.category || "General";
                    const operands = data.operands || [];
                    const flags = data.flags || [];
                    const example = data.example || "";
                    const pseudo = data.pseudo || "";
                    const resolution = data.resolution || "";

                    html += `
                <div class="doc-card">

                    <div class="doc-card-header">
                        <h2>${name}</h2>
                        <span class="doc-badge">${category}</span>
                    </div>

                    <div class="doc-section">
                        <h3>Description</h3>
                        <p>${data.description || ""}</p>
                    </div>

                    <div class="doc-section">
                        <h3>Syntax</h3>
                        <pre class="doc-code">${data.syntax || ""}</pre>
                    </div>
            `;

                    // Real instruction pseudocode
                    if (pseudo) {
                        html += `
                    <div class="doc-section">
                        <h3>Pseudocode</h3>
                        <pre class="doc-code">${pseudo}</pre>
                    </div>
                `;
                    }

                    // Pseudoinstruction resolution
                    if (resolution) {
                        html += `
                    <div class="doc-section">
                        <h3>Resolution</h3>
                        <pre class="doc-code">${resolution}</pre>
                    </div>
                `;
                    }

                    // Operands
                    html += `
                <div class="doc-section">
                    <h3>Operands</h3>
                    <table class="doc-table">
            `;

                    if (operands.length) {
                        operands.forEach(operand => {
                            const operandName =
                                Array.isArray(operand) ? operand[0] : operand;

                            const operandDesc =
                                Array.isArray(operand) ? operand[1] : "";

                            html += `
                        <tr>
                            <td>${operandName}</td>
                            <td>${operandDesc}</td>
                        </tr>
                    `;
                        });
                    } else {
                        html += `
                    <tr>
                        <td colspan="2">No operands</td>
                    </tr>
                `;
                    }

                    html += `
                    </table>
                </div>
            `;

                    // Flags
                    if (flags.length) {
                        html += `
                    <div class="doc-section">
                        <h3>Flags</h3>
                        <div class="doc-tags">
                `;

                        flags.forEach(flag => {
                            html += `
                        <span class="doc-tag">${flag}</span>
                    `;
                        });

                        html += `
                        </div>
                    </div>
                `;
                    }

                    // Example
                    if (example) {
                        html += `
                    <div class="doc-section">
                        <h3>Example</h3>
                        <pre class="doc-code">${example}</pre>
                    </div>
                `;
                    }

                    html += `
                </div>
            `;
                }

                return html;
            };

            return `
        <div class="doc-page">

            <div class="doc-header">
                <h1>Instruction Set</h1>
                <p>
                    Complete reference of all CPU instructions
                    and pseudoinstructions.
                </p>
            </div>

            <div class="doc-card">
                <div class="doc-section">
                    <h2>Instructions</h2>
                    <p>
                        These are the instructions supported directly by
                        the CPU hardware.
                    </p>
                </div>
            </div>

            ${renderInstructionCards(Instructions)}

            <div class="doc-card">
                <div class="doc-section">
                    <h2>Pseudoinstructions</h2>
                    <p>
                        Pseudoinstructions are convenient assembly commands
                        that are translated into one or more real instructions
                        by the assembler. They are used by this CPU architecture
                        to get around the four-bit limit to opcodes, and therefore
                        pseudoinstructions do not have their own opcodes.
                    </p>
                </div>
            </div>

            ${renderInstructionCards(Pseudoinstructions, true)}

        </div>
    `;
        }

    },

    io: {

        title: "I/O Protocol",

        render() {

            let html = `
            <div class="doc-page">
                <div class="doc-header">
                    <h1>Protocol</h1>
                    <p>
                        The I/O devices mapped to the last 16 data memory addresses use them to interact with the CPU.
                    </p>
                </div>
        `;

            for (const device of Object.values(Devices)) {
                html += `
            <div class="doc-card">
                <div class="doc-card-header">
                    <h2>${device.title}</h2>
                    <span class="doc-badge">Device</span>
                </div>
        `;

                if (device.description) {
                    html += `
                <div class="doc-section">
                    <h3>Description</h3>
                    <p>${device.description}</p>
                </div>
            `;
                }

                html += `
                <div class="doc-section">
                    <h3>Addresses</h3>
                    <table class="doc-table">
                        <thead>
                            <tr>
                                <th>Address</th>
                                <th>Operation</th>
                            </tr>
                        </thead>
                        <tbody>
        `;

                for (const [addr, entry] of Object.entries(device.addresses)) {
                    const accessClass = entry.access.toLowerCase().replace("/", "-");

                    html += `
                            <tr>
                                <td>${addr}</td>
                                <td>
                                    <span class="io-access ${accessClass}">${entry.access}</span>
                                    ${entry.description}
                                </td>
                            </tr>
                        `;
                }

                html += `
                        </tbody>
                    </table>
                </div>
            </div>
        `;
            }

            html += `
            </div>
        `;

            return html;

        }

    },

    help: {
        title: "Help Guide",

        render() {
            return renderDocumentation(Help);
        }
    },

    presets: {
        title: "Presets",

        render() {
            let html = `
            <div class="doc-page">
                <div class="doc-header">
                    <h1>Presets</h1>
                    <p>Pre-written programs that you can load into the editor.</p>
                </div>
            `;

            for (const [name, preset] of Object.entries(Presets)) {
                html += `
                    <div class="doc-card">
                        <div class="doc-card-header">
                            <h2>${preset.title}</h2>
                            <button class="doc-badge-button" onclick="loadPreset('${name}')">Load Preset</button>
                        </div>
                        <div class="doc-section">
                            <h3>By ${preset.author}</h3>
                            <p>${preset.description}</p>
                `

                if (preset.imageName) {
                    html += `
                                <img src="https://raw.githubusercontent.com/Cheze-Burgur/BatPU-Emulator---Web-Port/refs/heads/main/images/presets/${preset.imageName}.png">
                    `
                }

                html += `
                        </div>
                    </div>
                `;
            }

            html += `</div>`

            return html;
        },

    },

    about: {
        title: "About",

        render() {
            return renderDocumentation(About);
        }
    },

    changelog: {
        title: "Changelog",

        render() {
            const changelog = new ChangelogManager();
            return changelog.render();
        }
    }

};

/* ===== Documentation Data ===== */
const Instructions = {

    NOP: {

        syntax: "NOP",

        operands: [],

        description:
            "No operation. Opcode 0000"

    },

    HLT: {

        syntax: "HLT",

        operands: [],

        description:
            "Halts the program. Opcode 0001"

    },

    ADD: {

        category: "Arithmetic",

        syntax: "ADD rA rB rC",

        operands: [
            ["rA", "Source Register"],
            ["rB", "Source Register"],
            ["rC", "Destination Register"]
        ],

        description:
            "Adds two registers. Opcode 0010",

        flags: ["Z", "C"],

        pseudo: "rC = rA + rB;",

        example: "ADD r1 r2 r3"

    },

    SUB: {

        category: "Arithmetic",

        syntax: "SUB rA rB rC",

        operands: [
            ["rA", "Source Register"],
            ["rB", "Source Register"],
            ["rC", "Destination Register"]
        ],

        description:
            "Subtracts two registers. Opcode 0011",

        flags: ["Z", "C"],

        pseudo: "rC = rA - rB;",

        example: "SUB r1 r2 r3"

    },

    NOR: {

        category: "Arithmetic",

        syntax: "NOR rA rB rC",

        operands: [
            ["rA", "Source Register"],
            ["rB", "Source Register"],
            ["rC", "Destination Register"]
        ],

        description:
            "Preforms bitwise NOR upon two registers. Opcode 0100",

        flags: ["Z", "C"],

        pseudo: "rC = ~(rA | rB);",

        example: "NOR r1 r2 r3"

    },

    AND: {

        category: "Arithmetic",

        syntax: "AND rA rB rC",

        operands: [
            ["rA", "Source Register"],
            ["rB", "Source Register"],
            ["rC", "Destination Register"]
        ],

        description:
            "Preforms bitwise AND upon two registers. Opcode 0101",

        flags: ["Z", "C"],

        pseudo: "rC = rA & rB;",

        example: "AND r1 r2 r3"

    },

    XOR: {

        category: "Arithmetic",

        syntax: "XOR rA rB rC",

        operands: [
            ["rA", "Source Register"],
            ["rB", "Source Register"],
            ["rC", "Destination Register"]
        ],

        description:
            "Preforms bitwise XOR upon two registers. Opcode 0110",

        flags: ["Z", "C"],

        pseudo: "rC = rA ^ rB;",

        example: "XOR r1 r2 r3"

    },

    RSH: {

        category: "Arithmetic",

        syntax: "RSH rA rB",

        operands: [
            ["rA", "Source Register"],
            ["rB", "Destination Register"]
        ],

        description:
            "Shifts the bits of a register to the right. Opcode 0111",

        flags: ["Z", "C"],

        pseudo: "rB = rA >> 1;",

        example: "RSH r1 r2"

    },

    LDI: {

        category: "Register Manipulation",

        syntax: "LDI rA val",

        operands: [
            ["rA", "Destination Register"],
            ["val", "Immediate Value"]
        ],

        description:
            "Loads a value into a register. Opcode 1000",

        pseudo: "rA = val;",

        example: "LDI r1 128"

    },

    ADI: {

        category: "Register Manipulation",

        syntax: "ADI rA val",

        operands: [
            ["rA", "Destination Register"],
            ["val", "Immediate Value"]
        ],

        description:
            "Adds a value to a register. Opcode 1001",

        flags: ["Z", "C"],

        pseudo: "rA += val;",

        example: "ADI r1 128"

    },

    JMP: {

        category: "Branching and Subroutines",

        syntax: "JMP address",

        operands: [
            ["address", "Program Counter Address"]
        ],

        description:
            "Jumps to the specified instruction address. Opcode 1010",

        pseudo: "PC = address;",

        example: "JMP 256"

    },

    BRH: {

        category: "Branching and Subroutines",

        syntax: "BRH condition address",

        operands: [
            ["condition", "Flag Condition"],
            ["address", "Program Counter Address"]
        ],

        description:
            "Jumps to the specified instruction address if the condition is true. Opcode 1011",

        pseudo: "if (condition) PC = address;",

        example: "BRH C 256"

    },

    CAL: {

        category: "Branching and Subroutines",

        syntax: "CAL address",

        operands: [
            ["address", "Program Counter Address"]
        ],

        description:
            "Pushes the next address to the stack and jumps to the specified instruction address. Opcode 1100",

        pseudo: "stack.push(PC + 1); PC = address;",

        example: "CAL 256"

    },

    RET: {

        category: "Branching and Subroutines",

        syntax: "RET",

        operands: [],

        description:
            "Pops the last address from the stack and jumps to that address. Opcode 1101",

        pseudo: "PC = stack.pop();",

        example: `JMP 256
RET`

    },

    LOD: {

        category: "Memory Manipulation",

        syntax: "LOD rA rB offset",

        operands: [
            ["rA", "Pointer Register"],
            ["rB", "Destination Register"],
            ["offset", "Pointer Offset (4-Bit 2's Complement)"]
        ],

        description:
            "Loads from the data memory. Opcode 1110",

        pseudo: "rB = mem[rA + offset];",

        example: "LOD r1 r2 3"

    },

    STR: {

        category: "Memory Manipulation",

        syntax: "STR rA rB offset",

        operands: [
            ["rA", "Pointer Register"],
            ["rB", "Data Register"],
            ["offset", "Pointer Offset (4-Bit 2's Complement)"]
        ],

        description:
            "Stores a value to the data memory. Opcode 1111",

        pseudo: "mem[rA + offset] = rB;",

        example: "STR r1 r2 3"

    },

};

const Pseudoinstructions = {

    CMP: {

        category: "Pseudoinstruction",

        syntax: "CMP rA rB",

        operands: [
            ["rA", "Source Register"],
            ["rB", "Source Register"]
        ],

        description:
            "Compares the contents of two registers.",

        flags: ["Z", "C"],

        resolution: "SUB rA rB r0",

        example: "CMP r1 r5"

    },

    MOV: {

        category: "Pseudoinstruction",

        syntax: "MOV rA rB",

        operands: [
            ["rA", "Source Register"],
            ["rB", "Destination Register"]
        ],

        description:
            "Copies one register into another.",

        resolution: "ADD rA r0 rB",

        example: "MOV r1 r15"

    },

    LSH: {

        category: "Pseudoinstruction",

        syntax: "LSH rA rB",

        operands: [
            ["rA", "Source Register"],
            ["rB", "Destination Register"]
        ],

        description:
            "Shifts the bits of a register to the left.",

        flags: ["Z", "C"],

        resolution: "ADD rA rA rB",

        example: "LSH r2 r1"

    },

    INC: {

        category: "Pseudoinstruction",

        syntax: "INC rA",

        operands: [
            ["rA", "Source Register"]
        ],

        description:
            "Increments a register by one.",

        flags: ["Z", "C"],

        resolution: "ADI rA 1"

    },

    DEC: {

        category: "Pseudoinstruction",

        syntax: "DEC rA",

        operands: [
            ["rA", "Source Register"]
        ],

        description:
            "Decrements a register by one.",

        flags: ["Z", "C"],

        resolution: "ADI rA 255"

    },

    NOT: {

        category: "Pseudoinstruction",

        syntax: "NOT rA rB",

        operands: [
            ["rA", "Source Register"],
            ["rB", "Destination Register"]
        ],

        description:
            "Inverts the bits of a register (Bitwise NOT).",

        flags: ["Z", "C"],

        resolution: "NOR rA r0 rB",

        example: "NOT r2 r4"

    },

    NEG: {

        category: "Pseudoinstruction",

        syntax: "NEG rA rB",

        operands: [
            ["rA", "Source Register"],
            ["rB", "Destination Register"]
        ],

        description:
            "Negates a register (8-Bit 2's Complement).",

        flags: ["Z", "C"],

        resolution: "SUB r0 rA rB",

        example: "NEG r7 r8"

    },

}

export const DiagramComponents = {

    "instr-memory": `Stores the assembled program as a sequence of instructions, indexed from 0 to 1023. The Program Counter selects the next instruction to execute.
    Instructions can contain immediate values used by instructions such as LDI and ADI, conditions for branching, or the addresses of other instructions.`,

    alu: `Preforms arithmetic and logical operations on two 8-bit values. The operands can come either from the register file or the instruction memory in the form of an Add Immediate.
Outputs an 8-bit result of the operation and two "flags," Zero and Carry, which are used for conditional branching.
The operation being performed is determined by a 3-bit control signal from the Control ROM, depending on the instructions opcode.
The ALU is purely combinational, meaning it has no memory and it doesn't require a clock pulse to operate.`,

    registers: `Holds sixteen 8-bit values that are used by instructions and the ALU. Arithmetic and logic instructions read their operands from registers and write their results back to a register.
    Each register is identified by a 4-bit address, 0 to 15, with Register r0 fixed at zero; writes to it are ignored.`,

    "program-counter": `Tracks the index of the next instruction in the program. It advances after each instruction, or changes to a different address when an instruction jumps or branches.`,

    "data-memory": `Provides 256 single-byte addresses for values that programs can read from and write to (with the LOD and STR instructions, respectively).
    The last 16 addresses are reserved for interacting with I/O devices, with special functions depending on the device.`,

    stack: `Holds up to 16 return addresses for subroutine calls. CAL pushes the address to resume at before jumping to a subroutine, and RET pops that address to continue execution.
    A call on a full stack or a return on an empty stack reports an error.`,

    control: `Uses each instruction's opcode to select the operation to execute and activate the CPU components it requires.`,

    clock: `Each tick from the Clock executes one instruction; the execution rate can be adjusted, or an instruction can be advanced manually with Step Inst.`

};

const Devices = {

    screen: {

        title: "Pixel Display",

        description: "A 32x32 grid, where each pixel has two states, On or Off.",

        addresses: {

            240: {
                access: "Write",
                description: "X coordinate"
            },

            241: {
                access: "Write",
                description: "Y coordinate"
            },

            242: {
                access: "Write",
                description: "Draw pixel on write"
            },

            243: {
                access: "Write",
                description: "Clear pixel on write"
            },

            244: {
                access: "Read",
                description: "Read pixel state"
            },

            245: {
                access: "Write",
                description: "Flush buffer to front on write"
            },

            246: {
                access: "Write",
                description: "Clear buffer on write"
            }

        }

    },

    chars: {

        title: "Character Display",

        description: "A character display that can show up to 10 characters from a specialized charset.",

        addresses: {

            247: {
                access: "Write",
                description: "Write character to buffer"
            },

            248: {
                access: "Write",
                description: "Flush buffer to front on write"
            },

            249: {
                access: "Write",
                description: "Clear buffer on write"
            },

        }

    },

    num: {

        title: "Number Display",

        description: "An 8-Bit number display that can interpret the value it is displaying as either unsigned or as signed two's complement.",

        addresses: {

            250: {
                access: "Write",
                description: "Display number"
            },

            251: {
                access: "Write",
                description: "Clear display on write"
            },

            252: {
                access: "Write",
                description: "Switch display to signed mode on write"
            },

            253: {
                access: "Write",
                description: "Switch display to unsigned mode on write"
            },

        }

    },

    randnum: {

        title: "Random Number Generator",

        description: "A RNG that can generate a random 8-Bit number.",

        addresses: {

            254: {
                access: "Read",
                description: "Random Number"
            }

        }

    },

    controller: {

        title: "Controller",

        description: "A controller with 8 buttons used for taking user input, with each button corresponding to one bit of data.",

        addresses: {

            255: {
                access: "Read",
                description: "Controller state"
            }

        }

    }

};

const Help = {

    title: "Help Guide",
    description: "Quick guidance for using the emulator.",

    cards: [
        {
            title: "How to Write and Run a Program",
            badge: "Guide",

            sections: [
                {
                    title: "How to Use the Editor",

                    blocks: [
                        {
                            type: "paragraph",
                            content: [
                                { text: "The editor", style: "strong" },
                                { text: " is where you write your assembly programs. Using the 16 instructions specified by " },
                                { text: "Instruction Set Architecture (ISA)", style: "strong" },
                                { text: ", you can write programs that the CPU can execute. Each instruction and its operands should all be on their own separate lines." }
                            ]
                        },

                        {
                            type: "paragraph",
                            content: [
                                { text: "Comments", style: "strong" },
                                { text: " can be added to your program by using these symbols: " },
                                { text: "; // #", style: "code" },
                                { text: ". Everything after those symbols on that line will be ignored by the assembler." }
                            ]
                        },

                        {
                            type: "paragraph",
                            content: [
                                { text: "Definitions and labels", style: "strong" },
                                { text: " let you give names to values and instruction addresses. For example, you can write " },
                                { text: "define NAME VALUE", style: "code" },
                                { text: " to define a numeric value, then use " },
                                { text: "NAME", style: "code" },
                                { text: " as an operand. A label starts with a period, such as " },
                                { text: ".loop", style: "code" },
                                { text: "; use it as a jump or branch address. Labels can be placed on their own line or before an instruction, and can be referenced before they are declared." }
                            ]
                        },

                        {
                            type: "paragraph",
                            content: [
                                { text: "Once you have written your program, you can click the " },
                                { text: "Run", style: "strong" },
                                { text: " button to assemble and execute it, or click the " },
                                { text: "Step", style: "strong" },
                                { text: " button to execute it line by line." }
                            ]
                        },

                        {
                            type: "paragraph",
                            content: [
                                { text: "If there are any errors in your program, they will be displayed in the " },
                                { text: "Problems Panel", style: "strong" },
                                { text: " at the bottom of the screen." }
                            ]
                        }

                    ]
                }
            ]
        },

        {
            title: "What are the instructions?",
            badge: "Guide",

            sections: [
                {
                    title: "Instruction Syntax and Semantics",

                    blocks: [
                        {
                            type: "paragraph",
                            content: [
                                { text: "All of the instructions follow the same " },
                                { text: "syntax", style: "strong" },
                                { text: ". Each instruction has their own unique three-letter identifier, called a " },
                                { text: "mnemonic", style: "strong" },
                                { text: ". These should be the first thing on each line, followed by the " },
                                { text: "operands", style: "strong" },
                                { text: ", if any. An instruction can have up to three operands, which are separated by spaces. The operands can be " },
                                { text: "registers", style: "strong" },
                                { text: ", " },
                                { text: "immediate values", style: "strong" },
                                { text: ", or " },
                                { text: "program addresses", style: "strong" },
                                { text: ", depending on the function of the instruction." }
                            ]
                        },

                        {
                            type: "paragraph",
                            content: [
                                { text: "The instructions can fall into one of four categories: " },
                                { text: "Arithmetic", style: "strong" },
                                { text: ", " },
                                { text: "Register Manipulation", style: "strong" },
                                { text: ", " },
                                { text: "Branching and Subroutines", style: "strong" },
                                { text: ", and " },
                                { text: "Memory Manipulation", style: "strong" },
                                { text: "." },
                            ]
                        },

                        {
                            type: "list",
                            items: [
                                [{ text: "Arithmetic", style: "strong" }, { text: " perform mathematical and logical operations upon the values in registers." }],
                                [{ text: "Register Manipulation", style: "strong" }, { text: " allow you to load values into registers or add immediate values to them." }],
                                [{ text: "Branching and Subroutines", style: "strong" }, { text: " allow you to jump to different parts of your program, or call subroutines." }],
                                [{ text: "Memory Manipulation", style: "strong" }, { text: " allow you to read from and write to the data memory." }]
                            ]
                        }
                    ]
                }
            ]
        },

        {
            title: "Using the CPU",
            badge: "Guide",

            sections: [
                {
                    title: "Math and Registers",

                    blocks: [
                        {
                            type: "paragraph",
                            content: [
                                { text: "The CPU has 16 registers, which are used to store values for use in your program. You can view or edit the contents of the registers in the " },
                                { text: "Registers Panel", style: "strong" },
                                { text: "." }
                            ]
                        },

                        {
                            type: "paragraph",
                            content: [
                                { text: "To perform mathematical operations, you can use the arithmetic instructions to manipulate the values in the registers. To reference a register for use in an instruction, you type the letter r followed by the register number (0- 15). For example, to reference register 3, you would type " },
                                { text: "r3", style: "code" },
                                { text: "." }
                            ]
                        },

                        {
                            type: "paragraph",
                            content: [
                                { text: "Register 0 is what is called a " },
                                { text: "zero register", style: "strong" },
                                { text: ", which means it always contains the value 0. You can read from it like a normal register, but you cannot write to it. Any attempt to write to r0 will be ignored. r0 will always contain and read as zero, which can be useful for certain operations, such as clearing a register or comparing values." }
                            ]
                        }
                    ]
                },

                {
                    title: "Branching and Subroutines",

                    blocks: [
                        {
                            type: "paragraph",
                            content: [
                                { text: "To allow the creation and execution of complex programs, the CPU has to be able to " },
                                { text: "compare values and conditions", style: "strong" },
                                { text: ", and " },
                                { text: "create loops and reusable functions", style: "strong" },
                                { text: ". The Arithmetic-Logic Unit (ALU) can already perform mathematical and logical operations on values, so the CPU just has to be able to decide what to do depending on the result." }
                            ]
                        },

                        {
                            type: "paragraph",
                            content: [
                                { text: "The " },
                                { text: "JMP", style: "strong" },
                                { text: " and " },
                                { text: "BRH", style: "strong" },
                                { text: " instructions allow you to do just that. The JMP instruction takes in one number from 0-1023 and sets the address of the " },
                                { text: "program counter", style: "strong" },
                                { text: " to that value, effectively \"jumping\" over to that instruction. The BRH instruction functions similarly, although it will only jump if a certain condition is met; this is called " },
                                { text: "conditional branching", style: "strong" },
                                { text: ". The conditions are based off properties of the last calculation the ALU has made. These properties are called " },
                                { text: "flags", style: "strong" },
                                { text: ". There are two flags: " },
                                { text: "Zero", style: "strong" },
                                { text: " and " },
                                { text: "Carry", style: "strong" },
                                { text: ". The Zero flag is true if the result of the last calculation was equal to 0. Carry is set when addition overflows or subtraction completes without a borrow. These conditions can also be inverted, bringing the total number of conditions up to four: Zero, Not Zero, Carry, and Not Carry." }
                            ]
                        },

                        {
                            type: "paragraph",
                            content: [{ text: "Possible conditions for branching include:" }]
                        },

                        {
                            type: "table",

                            header: [
                                [{ text: "Condition" }],
                                [{ text: "Aliases" }],
                                [{ text: "Description" }]
                            ],

                            rows: [
                                [
                                    [{ text: "Zero (Z)", style: "strong" }],
                                    [
                                        { text: "0", style: "code" },
                                        { text: "  " },
                                        { text: "Z", style: "code" },
                                        { text: "  " },
                                        { text: "ZERO", style: "code" },
                                        { text: "  " },
                                        { text: "EQ", style: "code" },
                                        { text: "  " },
                                        { text: "=", style: "code" }
                                    ],
                                    [{ text: "Branches when the Zero flag is set (result equals zero)." }]
                                ],

                                [
                                    [{ text: "Not Zero (!Z)", style: "strong" }],
                                    [
                                        { text: "!0", style: "code" },
                                        { text: "  " },
                                        { text: "!Z", style: "code" },
                                        { text: "  " },
                                        { text: "NZ", style: "code" },
                                        { text: "  " },
                                        { text: "!ZERO", style: "code" },
                                        { text: "  " },
                                        { text: "NZERO", style: "code" },
                                        { text: "  " },
                                        { text: "NOTZERO", style: "code" },
                                        { text: "  " },
                                        { text: "NE", style: "code" },
                                        { text: "  " },
                                        { text: "!=", style: "code" }
                                    ],
                                    [{ text: "Branches when the Zero flag is not set (result is not zero)." }]
                                ],

                                [
                                    [{ text: "Carry (C)", style: "strong" }],
                                    [
                                        { text: "C", style: "code" },
                                        { text: "  " },
                                        { text: "CARRY", style: "code" },
                                        { text: "  " },
                                        { text: "GE", style: "code" },
                                        { text: "  " },
                                        { text: ">=", style: "code" }
                                    ],
                                    [{ text: "Branches when Carry is set (addition overflowed or subtraction did not borrow)." }]
                                ],

                                [
                                    [{ text: "Not Carry (!C)", style: "strong" }],
                                    [
                                        { text: "!C", style: "code" },
                                        { text: "  " },
                                        { text: "NC", style: "code" },
                                        { text: "  " },
                                        { text: "!CARRY", style: "code" },
                                        { text: "  " },
                                        { text: "NCARRY", style: "code" },
                                        { text: "  " },
                                        { text: "NOTCARRY", style: "code" },
                                        { text: "  " },
                                        { text: "LT", style: "code" },
                                        { text: "  " },
                                        { text: "<", style: "code" }
                                    ],
                                    [{ text: "Branches when Carry is clear (addition did not overflow or subtraction borrowed)." }]
                                ]
                            ]
                        },

                        {
                            type: "paragraph",
                            content: [
                                { text: "JMP and BRH take care of creating loops and comparing conditions, while " },
                                { text: "CAL", style: "strong" },
                                { text: " and " },
                                { text: "RET", style: "strong" },
                                { text: " take care of creating reusable functions, called " },
                                { text: "subroutines", style: "strong" },
                                { text: ". The CAL instruction functions similarly to the JMP function, except it will " },
                                { text: "push", style: "strong" },
                                { text: " the instruction immediately after it to the " },
                                { text: "Call Stack", style: "strong" },
                                { text: ". The RET instruction can then be used to " },
                                { text: "pop", style: "strong" },
                                { text: " that saved address and jump back to it. This means that if you have a block of instructions with a RET instruction at the end, you can use CAL to jump to that block as many times as you want. You can even have a subroutine call another subroutine inside of it." }
                            ]
                        }
                    ]
                }
            ]
        }
    ]
};

export const Presets = {

    helloworld: {

        title: "Hello World!",

        author: "MattBatWings",

        description: 'Writes "HELLOWORLD" in the Character Display.',

        imageName: "helloworldimg",

        code: `; Hello World - By MattBatWings

; Clear character buffer
LDI r15 249
STR r15 r0

; Write "HELLOWORLD"
LDI r15 247

LDI r14 8
STR r15 r14
LDI r14 5
STR r15 r14
LDI r14 12
STR r15 r14
LDI r14 12
STR r15 r14
LDI r14 15
STR r15 r14
LDI r14 23
STR r15 r14
LDI r14 15
STR r15 r14
LDI r14 18
STR r15 r14
LDI r14 12
STR r15 r14
LDI r14 4
STR r15 r14

; Push character buffer
LDI r15 248
STR r15 r0

HLT
`

    },

    dvdlogo: {

        title: "DVD Logo",

        author: "zPippo",

        description: "Displays the clssic bouncing DVD logo on the pixel display.",

        imageName: "dvdlogoimg",

        code: `; DVD LOGO - By zPippo

ldi r15 249
str r15 r0
ldi r15 247
ldi r1 4
str r15 r1
ldi r1 22
str r15 r1
ldi r1 4
str r15 r1
ldi r1 0
str r15 r1
str r15 r1
str r15 r1
str r15 r1
str r15 r1
str r15 r1
str r15 r1
ldi r15 248
str r15 r0

ldi r1 0
ldi r2 79
str r1 r2
adi r1 1
ldi r2 201
str r1 r2
adi r1 1
ldi r2 230
str r1 r2
adi r1 1
ldi r2 224
str r1 r2
adi r1 1
ldi r2 231
str r1 r2
adi r1 1
ldi r2 168
str r1 r2
adi r1 1
ldi r2 231
str r1 r2
adi r1 1
ldi r2 224
str r1 r2
adi r1 1
ldi r2 239
str r1 r2
adi r1 1
ldi r2 105
str r1 r2
adi r1 1
ldi r2 70
str r1 r2
adi r1 1

ldi r1 0 ; X position
ldi r2 0 ; Y position
ldi r3 1 ; X velocity
ldi r4 1 ; Y velocity

ldi r11 246
ldi r12 240
ldi r13 241
ldi r14 242
ldi r15 245

;.loop
str r11 r0
cal 68 ; .draw_logo
str r15 r0
cal 90 ; .movement
cal 93 ; .collision

jmp 62 ; .loop


; .draw_logo
ldi r8 0
ldi r9 11
ldi r10 1
    ; .next_byte
    lod r8 r7
    ldi r6 8
    add r8 r1 r8
    str r12 r8
    sub r8 r1 r8
    ; .next_pixel
        adi r6 255
		
        and r7 r10 r0
        brh Z 83; .skip_pixel
        add r6 r2 r6
        str r13 r6
        sub r6 r2 r6
        str r14 r0
        ; .skip_pixel
        rsh r7 r7

        add r6 r0 r6
        brh !Z 76; .next_pixel

    adi r8 1
    sub r8 r9 r0
    brh !Z 71; .next_byte

ret


; .movement
add r1 r3 r1
add r2 r4 r2
ret

; .collision
ldi r5 21
ldi r6 24
sub r1 r5 r0
brh Z 104; .invert_x
sub r1 r0 r0
brh Z 104; .invert_x
; .y_check
sub r2 r6 r0
brh Z 106; .invert_y
sub r2 r0 r0
brh Z 106; .invert_y
ret

; .invert_x
sub r0 r3 r3
jmp 99; .y_check

; .invert_y
sub r0 r4 r4
ret
`

    },

    fibonacci: {

        title: "Fibonacci Sequence",

        author: "Cheze",

        description: "Calculates the fibonacci sequence",

        code: `// Fibonacci sequence - By Cheze

LDI r1 247
LDI r2 6
STR r1 r2
LDI r2 9
STR r1 r2
LDI r2 2
STR r1 r2
LDI r2 15
STR r1 r2
LDI r2 14
STR r1 r2
LDI r2 1
STR r1 r2
LDI r2 3
STR r1 r2
LDI r2 3
STR r1 r2
LDI r2 9
STR r1 r2
LDI r1 248
STR r1 r0

LDI r1 0 // A
LDI r2 1 // B
LDI r3 0 // Next
LDI r4 12 // Counter
LDI r5 250 // Display Pointer
LDI r6 1 // Memory Pointer

// loop
    // Next = A + B
    ADD r1 r2 r3

    // A = B
    ADD r2 r0 r1

    // B = Next
    ADD r3 r0 r2

    // Update Display and Store Value
    STR r5 r3
    STR r6 r1

    // Update Counters
    ADI r6 1
    ADI r4 255
    BRH !Z 27

// Store final value
STR r6 r3

HLT
`

    }

}

const About = {
    title: "About",
    description: "A web-based CPU emulator for learning assembly, CPU architecture, and low-level programming.",

    cards: [
        {
            title: "Project Overview",
            badge: "Info",
            sections: [
                {
                    title: "What is this?",
                    blocks: [
                        {
                            type: "paragraph",
                            content: [
                                { text: "This is a web-based emulator for a digital CPU, designed to go along with " },
                                { text: "MattBatWings'", style: "link", href: "https://github.com/mattbatwings" },
                                { text: "Redstone CPU", style: "link", href: "https://github.com/mattbatwings/BatPU-2" },
                                { text: "I made this as a kind of companion project while I was building his in-game CPU design, as a way to better understand how and why everything works in a more technical way than just building the circuits." }
                            ]
                        }
                    ]
                },

                {
                    title: "Features",
                    blocks: [
                        {
                            type: "list",
                            items: [
                                { text: "Complete emulator matching the capabilities of the original CPU" },
                                { text: "Visual displays for program output" },
                                { text: "Input controller for user interaction" },
                                { text: "Display of the ALU flag states" },
                                { text: "Panels to view the contents of the Registers, Memory, and Call Stack" },
                                { text: "Text editor for writing and assembling programs based on the ISA" },
                                { text: "Error detection and reporting" },
                                { text: "Full ISA and Protocol documentation" },
                                { text: "Preset programs that you can load into the editor" },
                                { text: "A diagram of the CPU layout" },
                                { text: "Tons of options for customization" },
                                { text: "And much more!" }
                            ]
                        },

                        {
                            type: "paragraph",
                            content: [
                                { text: "For more information, check out the " },
                                { text: "README", style: "link", href: "https://github.com/Cheze-Burgur/BatPU-Emulator/blob/main/.github/README.md" },
                                { text: " in the project repository." }
                            ]
                        }
                    ]
                }
            ]
        },

        {
            title: "Credits",
            badge: "Credits",

            sections: [
                {
                    title: "Special Thanks to:",
                    blocks: [
                        {
                            type: "list",
                            items: [
                                [
                                    { text: "MattBatWings", style: ["strong", "link"], href: "https://github.com/mattbatwings" },
                                    { text: " for the original CPU design, Instruction Set, Protocol, and for being an amazing teacher and great source of inspiration for this project." }
                                ],
                                [
                                    { text: "AdoHTQ", style: ["strong", "link"], href: "https://github.com/AdoHTQ" },
                                    { text: " for the original emulator layout/design." }
                                ]
                            ]
                        }
                    ]
                }
            ]
        },

        {
            title: "Contributors",
            badge: "Credits",

            sections: [
                {
                    title: "Special Thanks to:",
                    blocks: [
                        {
                            type: "list",
                            items: [
                                [
                                    { text: "ArmadilloMike", style: ["strong", "link"], href: "https://github.com/ArmadilloMike" },
                                    { text: " for some bugfixing/styling help and feedback." }
                                ]
                            ]
                        }
                    ]
                }
            ]
        }
    ]
}

const Changelog = [
    {
        version: "1.0.0",
        tags: ["INITIAL RELEASE"],
        date: "July 7, 2026",
        entries: [
            { text: "First public release of the emulator." },
            { text: "ISA and Protocol implemented." },
            { text: "Basic UI and controls functional." },
            { text: "Documentation and Error Detection framework started." },
        ]
    },
    {
        version: "1.1.0",
        tags: ["BUGFIXING", "UI & STYLING", "QUALITY OF LIFE"],
        date: "July 8, 2026",
        entries: [
            { text: "Modal styling updated to improve consistency." },
            { text: "Other general styling improvements." },
            { text: "Improved execution rate slider" },
            { text: "Fixed issue with memory display not updating correctly after device writes." },
            { text: "Fixed bug with the controller not updating its state correctly when buttons are pressed." },
            { text: "ISA and Protocol documentation finished." },
            { text: "Added help and about pages." },
            { text: "Added changelog." },
            { text: "Will anyone actually read this?" },
        ]
    },
    {
        version: "1.2.0",
        tags: ["NEW FEATURES", "UI & STYLING", "BUGFIXING"],
        date: "July 9, 2026",
        entries: [
            { text: "Implemented error detection and handling." },
            {
                text: "Added line numbering to the side of the editor.",
                children: [
                    { text: "First column displays line numbers." },
                    { text: "Second column displays instruction numbers (Ignores comments and empty lines)." },
                ]
            },
            { text: "Added a stack display panel to show the size and top of the stack." },
            {
                text: [
                    { text: "Made Program Counter render with " },
                    { text: "cpu.pc - 1", style: "code" },
                    { text: ". Temporary fix. Program Counter will be changed to start at 0 in future updates." },
                ]
            },
            { text: "Added PC display placeholder for when the program counter is not running." },
            { text: "Added a link to the project repository." },
            { text: "Finished about page with project overview and features." },
            { text: "Began work on the about page" },
            { text: "Small styling improvements." },
            { text: "There are probably a ton of bugs so if you find any please let me know!" },
        ]
    },
    {
        version: "1.2.1",
        tags: ["UI & STYLING", "QUALITY OF LIFE"],
        date: "July 10, 2026",
        entries: [
            { text: "Fixed bug with speed slider being off-center" },
            { text: "Made UI panels/IO Windows wider" },
            { text: "Improved sizing of text field gutter" },
            {
                text: "Disabled spellcheck underlining in editor",
                children: [
                    { text: "Built in error underlining will be added soon, probably" },
                ]
            },
            { text: "Improved the look of stack display" },
            { text: "Made resetting the CPU also reset the stack" },
            { text: "Added credits in About page" },
        ]
    },
    {
        version: "1.3.0",
        tags: ["NEW FEATURES", "QUALITY OF LIFE"],
        date: "July 13, 2026",
        entries: [
            {
                text: "Created menu for loading presets",
                children: [
                    { text: "Presets are just pre-written programs that are ready for use" },
                    { text: "Credit is given to the creators of the programs" },
                    {
                        text: "More presets will be added as the emulator gets closer to being complete; currently it is only powerful enough to run the dvd logo program, one of the simplest programs in Matt's showcase, and it doesn't really work that well."
                    },
                ]
            },
            { text: "Added a folder in the repository for storing images for use in the preset menu" },
            { text: "Added custom alert box library" },
            { text: "Added a new type of button for use in the documentation menus" },
            { text: "Fixed bug with the pixel display clearing both the buffer and front on clear" },
        ]
    },
    {
        version: "1.3.1",
        tags: ["BUGFIXING"],
        date: "July 16, 2026",
        entries: [
            { text: "Implemented the character set for the Character Display" },
            { text: "Made writing to the character display actually work" },
            { text: "Added a new preset using the character display" },
            { text: "Added a new section to the help page" },
        ]
    },
    {
        version: "1.4.0",
        tags: ["BUGFIXING", "QUALITY OF LIFE"],
        date: "July 16, 2026",
        entries: [
            { text: "Improved the way fast execution rates are handled, drastically increasing speed" },
            { text: "Made UI only update registers, memory cells, flags, etc. that were updated in that tick" },
            {
                text: [
                    { text: "Made comments work with " },
                    { text: ";", style: "code" },
                    { text: ", " },
                    { text: "//", style: "code" },
                    { text: ", and " },
                    { text: "#", style: "code" },
                ]
            },
            { text: "Updated project README" },
        ]
    },
    {
        version: "1.4.1",
        tags: ["BUGFIXING"],
        date: "July 16, 2026",
        entries: [
            { text: "Added handlers for stack over/underflow" },
            { text: "Fixed the missalignment between the ISA and Assembler for the LOD and STR instructions." },
        ]
    },
    {
        version: "1.5.0",
        tags: ["NEW FEATURES", "QUALITY OF LIFE"],
        date: "July 30, 2026",
        entries: [
            { text: "Increased the speed at which programs can run" },
            { text: "Added the options to save and load programs to and from localStorage" },
            { text: "Added the options to import/export programs as assembly (.as) files" },
            { text: "Added the options to import/export programs as machine code (.mc) files" },
        ]
    },
    {
        version: "1.6.0",
        tags: ["UI & STYLING"],
        date: "August 9, 2026",
        entries: [
            {
                text: "Completely refactored the styling system",
                children: [
                    { text: "Switched all hardcoded colors to CSS variables" },
                    { text: "Cleaned up the basic styling, I think it looks a lot cleaner now :)" },
                    {
                        text: [
                            { text: "Implemented Site Themes! You can now switch between the default and light modes, along with a special \"machine\" theme, which is based off of the original " },
                            { text: "virtual machine's color scheme", style: "link", href: "https://github.com/AdoHTQ/Batpu2-VM" },
                            { text: ". More themes will come soon!" },
                        ]
                    },
                ]
            },
            {
                text: [
                    { text: "Added a new settings menu for switching between the different site themes. More functionality may be added later." },
                ]
            },
            { text: "Updated README to better reflect recent changes and improvements" },
        ]
    },
    {
        version: "1.6.1",
        tags: ["BUGFIXING"],
        date: "August 9, 2026",
        entries: [
            {
                text: "Fixed screen pixels",
                children: [
                    { text: "Pixels were being generated from top to bottom instead of bottom to top" },
                ]
            },
            {
                text: "Fixed controller button mapping",
                children: [
                    { text: "Buttons were mapped in the wrong order. Order should have been &lt; v &gt; ^ b a 1 2 instead of &lt; ^ V &gt; a b 1 2" },
                ]
            },
        ]
    },
    {
        version: "1.6.2",
        tags: ["UI & STYLING"],
        date: "August 17, 2026",
        entries: [
            {
                text: [
                    { text: "New \"Nord\" theme based off " },
                    { text: "https://www.nordtheme.com", style: "link", href: "https://www.nordtheme.com" },
                ]
            },
        ]
    },
    {
        version: "1.7.0",
        tags: ["QUALITY OF LIFE"],
        date: "August 17, 2026",
        entries: [
            {
                text: "Completely refactored the single large script.js file into multiple smaller, more managible files",
                children: [
                    { text: "main.js contains and initializes the Machine class" },
                    { text: "ui.js handles UI updates" },
                    { text: "cpu.js contains the main CPU logic" },
                    { text: "assembler.js contains the built in assembler" },
                    { text: "memory.js handles updates to the data memory" },
                    { text: "devices.js contains the I/O devices and their logic" },
                    { text: "saveManager.js handles saving and loading programs" },
                    { text: "utils.js contains misc. helper functions" },
                    { text: "docs.js contains the documentation" },
                ]
            },
            { text: "Now that this large peice of housekeeping is done, i want to focus on making updates that are more focused on making new or improving existing features" },
        ]
    },
    {
        version: "1.8.0",
        tags: ["QUALITY OF LIFE", "UI & STYLING"],
        date: "August 30, 2026",
        entries: [
            { text: "Added basic mobile support. Still some bugs to work out but we'll get to those later" },
        ]
    },
    {
        version: "1.9.0",
        tags: ["QUALITY OF LIFE", "NEW FEATURES"],
        date: "September 11, 2026",
        entries: [
            {
                text: "Added new settings:",
                children: [
                    { text: "Reset Confirmation on CPU reset and Page Refresh" },
                    { text: "Editor Save Interval (Can be set to off or 5, 15, 30 seconds, 1 or 5 minutes)" },
                    { text: "Default site panel (Mobile only)" },
                    { text: "Keybind Remapping (Run, Step, Controller Buttons, etc.)" },
                ]
            },
            {
                text: "New site themes:",
                children: [
                    { text: "High Contrast (Dark)" },
                    { text: "High Contrast (Light)" },
                ]
            },
            { text: "Cleaned up modal styling" },
        ]
    },
    {
        version: "1.9.1",
        tags: ["QUALITY OF LIFE", "ACCESSIBILITY"],
        date: "September 20, 2026",
        entries: [
            { text: "Improved accessibility features" },
            { text: "Created site.webmanifest file for better support as a Progressive Web App (PWA)" },
            { text: "Added syntax highlighting to the editor (can be disabled in settings)" },
            { text: "Most panels that display data in binary can now also display data in hexadecimal" },
            { text: "styles.css file has been split into styles.css and themes.css for better organization" },
            { text: "Probably some other changes" },
        ]
    },
    {
        version: "1.9.2",
        tags: ["QUALITY OF LIFE"],
        date: "September 26, 2026",
        entries: [
            { text: "Moved the settingsManager object to a separate file for better organization" },
            {
                text: "Added options to hide the line numbers beside the editor, replace the controller button text with the names of the keys they are mapped to, and highlight the instruction currently being executed in the editor"
            },
        ]
    },
    {
        version: "1.10.0",
        tags: ["NEW FEATURES", "QUALITY OF LIFE"],
        date: "October 16, 2026",
        entries: [
            { text: "Added Fibonacci sequence preset." },
            {
                text: "Added an interactive diagram of the CPU's layout!",
                children: [
                    { text: "Major work in progress, but basic functionality is there." },
                    { text: "Users can choose to render the diagram through a basic canvas or as an SVG." },
                    { text: "Clicking on a component in the diagram will display information about it." },
                    { text: "There are also some separate buttons that function the in same way as clicking on a component (for accessibility)." },
                    {
                        text: [
                            { text: "Diagram layout is based on the diagram used by MattBatWings in his " },
                            { text: "Tutorial Series", style: "link", href: "https://www.youtube.com/watch?v=osFa7nwHHz4&list=PL5LiOvrbVo8nPTtdXAdSmDWzu85zzdgRT" },
                            { text: "." },
                        ]
                    },
                ]
            },
            { text: "You can now click on the value display of the Execution Rate slider to type in a specific value." },
            { text: "Other small changes :)" },
            {
                text: [
                    { text: "As always, feel free to " },
                    { text: "leave suggestions for improvements", style: "link", href: "https://github.com/Cheze-Burgur/BatPU-Emulator---Web-Port/discussions" },
                    { text: ", or " },
                    { text: "open a pull request", style: "link", href: "https://github.com/Cheze-Burgur/BatPU-Emulator---Web-Port/pulls" },
                    { text: " if you find a bug, or if you want to contribute to the project!" },
                ]
            },
        ]
    },
    {
        version: "1.10.1",
        tags: ["UI & Styling"],
        date: "October 17, 2026",
        entries: [
            {
                text: "I know I said I would work on the diagram, but there were some styling issues that were annoying me, so I fixed those first.",
                children: [
                    { text: "Removed redundant theme variables" },
                    { text: "Went back and redid color selection for the machine and nord themes to improve text contrast" },
                    { text: "Replaced repeated calls of accent colors with more semantic variables so accent colors could actually be their respective colors" },
                    { text: "Improved the styling of tables" },
                    { text: "Properly centered the I/O devices" },
                    { text: "Made the I/O devices larger" },
                    { text: "Fixed a lot of issues with the mobile problems panel" },
                    { text: "Added slide-in animations for the mobile navigation and problems panel" },
                    { text: "Disabled text selection on all buttons and diagram components" },
                    {
                        text: [
                            { text: "Added new " },
                            { text: "Solarized", style: "link", href: "https://ethanschoonover.com/solarized/" },
                            { text: " color themes" },
                        ]
                    },
                ]
            },
        ]
    },
    {
        version: "1.11.0",
        tags: ["NEW FEATURES", "QUALITY OF LIFE"],
        date: "November 27, 2026",
        entries: [
            {
                text: "After a long break, I've finally finished the diagram!",
                children: [
                    { text: "The diagram is fully functional, displaying a map of the CPU layout" },
                    { text: "Clicking a component in the diagram will display information about it" },
                ]
            },
            {
                text: [
                    { text: "README.md", style: "code" },
                    { text: " has been updated to reflect latest updates" },
                ]
            },
            {
                text: "Added breakpoints to the editor",
                children: [
                    { text: "Clicking the buttons to the side of the line numbers will toggle a breakpoint on that line" },
                    { text: "Breakpoints will be highlighted in red" },
                    { text: "When the CPU is running, it will pause when it reaches a breakpoint" },
                ]
            },
            { text: "You can now step backwards through the program execution" },
            {
                text: "You can now directly edit the values of registers and memory cells via the new inputs that appear on click",
                children: [
                    {
                        text: [
                            { text: "You can enter decimal values, or you can enter binary/hex values by using the " },
                            { text: "0b", style: "code" },
                            { text: " or " },
                            { text: "0x", style: "code" },
                            { text: " prefixes" },
                        ]
                    },
                ]
            },
            { text: "Updated changelog to better use semantic versioning instead of what I was doing before" },
        ]
    },
    {
        version: "1.12.0",
        tags: ["QUALITY OF LIFE", "UI & STYLING"],
        date: "November 28, 2026",
        entries: [
            {
                text: "Added deterministic randomness to the RNG",
                children: [
                    { text: "You can enable or disable the set seed in the settings" },
                    { text: "You can also set the value of the seed in the settings" },
                ]
            },
            { text: "Updated styling for most input fields" },
            { text: "Made invalid input reporting consistent across fields" },
        ]
    },
    {
        version: "1.13.0",
        tags: ["QUALITY OF LIFE", "UI & STYLING"],
        date: "November 29, 2026",
        entries: [
            {
                text: "Improved upon the problems panel",
                children: [
                    { text: "The detection framework now detects errors regarding the whole program instead of just individual instructions" },
                    { text: "There are now warnings that use the previously unused status" }
                ]
            },
            { text: "Completely refactored most of the documentation pages" }
        ]
    },
    {
        version: "1.13.1",
        tags: ["NEW FEATURES", "BUGFIXING"],
        date: "November 29, 2026",
        entries: [
            {
                text: "Parity changes for the emulator to match Matt's assembler",
                children: [
                    { text: "Allowed immediate values to be written as negative numbers (range is now -128 to 255)" },
                    { text: "Added support for character literals as immediate values. You can use any letter, along with some punctuation, enclosed in single or double quotes" },
                    { text: "Expanded the list of valid branch condition aliases (see help menu)" },
                    { text: "Added full support for the pseudoinstructions used by Matt's assembler (see ISA reference)" }
                ]
            },
            { text: "Improved the way syntax highlighting is applied" },
            { text: "Removed some unnecessary duplicate definitions" },
        ]
    },
    {
        version: "1.13.2",
        tags: ["BUGFIXING", "UI & STYLING"],
        date: "December 5, 2026",
        entries: [
            { text: "Finished implementing the I/O Symbols from Matt's assembler" },
            { text: "Made some of the important ui elements have hover effects" },
            {
                text: "Added a popover element to the stack display that shows the contents of the stack",
                children: [
                    { text: "Toggles when the panel displaying the top of the stack is clicked" },
                    {
                        text: [
                            { text: "Lists the stack entries from top to bottom, with each entry labeled by its index in " },
                            { text: "cpu.stack", style: "code" },
                        ]
                    }
                ]
            }
        ]
    },
    {
        version: "1.13.3",
        tags: ["BUGFIXING", "QUALITY OF LIFE"],
        date: "December 6, 2026",
        entries: [
            { text: "Continueing with the parity changes, labels and definitions have been added to the assembler (check help menu for usage)" },
            { text: "Minor refactor to the way the assembler handles instruction detection and parsing" }
        ]
    }
];