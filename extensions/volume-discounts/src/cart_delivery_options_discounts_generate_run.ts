import type {
  CartDeliveryOptionsDiscountsGenerateRun as RunInput,
  CartDeliveryOptionsDiscountsGenerateRunResult as FunctionRunResult,
} from "../generated/api";

const EMPTY_RESULT: FunctionRunResult = { operations: [] };

export function cartDeliveryOptionsDiscountsGenerateRun(_input: RunInput): FunctionRunResult {
  return EMPTY_RESULT;
}
