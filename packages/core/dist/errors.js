import { EXIT_CODES } from "./exit-codes.js";
export class OpndogError extends Error {
    exitCode;
    constructor(message, exitCode = EXIT_CODES.EXTERNAL_FAILURE) {
        super(message);
        this.name = "OpndogError";
        this.exitCode = exitCode;
    }
}
//# sourceMappingURL=errors.js.map