import * as v from "valibot";

export const greetPath = "/greet";

export const GreetingRequest = v.object({ name: v.pipe(v.string(), v.trim(), v.nonEmpty()) });
export type GreetingRequest = v.InferOutput<typeof GreetingRequest>;

export const GreetingResponse = v.object({ greeting: v.pipe(v.string(), v.nonEmpty()) });
export type GreetingResponse = v.InferOutput<typeof GreetingResponse>;

export const InputError = v.object({
  _tag: v.literal("InputError"),
  field: v.literal("name"),
  message: v.pipe(v.string(), v.nonEmpty()),
});
export type InputError = v.InferOutput<typeof InputError>;
