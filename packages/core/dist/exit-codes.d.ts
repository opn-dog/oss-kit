export declare const EXIT_CODES: {
    readonly SUCCESS: 0;
    readonly VALIDATION_ERROR: 2;
    readonly AUTH_ERROR: 3;
    readonly EXTERNAL_FAILURE: 4;
    readonly QUALITY_GATE_FAILURE: 5;
    readonly SECURITY_GATE_FAILURE: 6;
    readonly HUMAN_ACTION_REQUIRED: 7;
};
export type ExitCode = (typeof EXIT_CODES)[keyof typeof EXIT_CODES];
//# sourceMappingURL=exit-codes.d.ts.map