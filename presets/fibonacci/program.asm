// Fibonacci sequence - By Cheze

LDI r1 write_char
LDI r2 "F"
STR r1 r2
LDI r2 "I"
STR r1 r2
LDI r2 "B"
STR r1 r2
LDI r2 "O"
STR r1 r2
LDI r2 "N"
STR r1 r2
LDI r2 "A"
STR r1 r2
LDI r2 "C"
STR r1 r2
LDI r2 "C"
STR r1 r2
LDI r2 "I"
STR r1 r2
LDI r1 buffer_chars
STR r1 r0

LDI r1 0 // A
LDI r2 1 // B
LDI r3 0 // Next
LDI r4 12 // Counter
LDI r5 250 // Display Pointer
LDI r6 1 // Memory Pointer

.loop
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
    INC r6
    DEC r4
    BRH !Z .loop

// Store final value
STR r6 r3

HLT
