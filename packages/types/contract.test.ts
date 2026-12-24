import type { ApiFailure, DecimalString } from "@river-edge/types";

type Expect<T extends true> = T;
export type ContractChecks = [
  Expect<"9007199254740993.07" extends DecimalString ? true : false>,
  Expect<number extends DecimalString ? false : true>,
  Expect<{ kind: "validation"; status: 500; issueCount: 1 } extends ApiFailure ? false : true>,
  Expect<{ kind: "http" } extends ApiFailure ? false : true>,
];
