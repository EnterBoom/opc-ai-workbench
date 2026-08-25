"use strict";

const configuredNow = process.env.OPC_VISUAL_TEST_NOW;

if (configuredNow) {
  const NativeDate = globalThis.Date;
  const fixedEpoch = NativeDate.parse(configuredNow);

  if (!Number.isFinite(fixedEpoch)) {
    throw new Error(`Invalid OPC_VISUAL_TEST_NOW: ${configuredNow}`);
  }

  globalThis.Date = new Proxy(NativeDate, {
    apply(target) {
      return new target(fixedEpoch).toString();
    },
    construct(target, args, newTarget) {
      return Reflect.construct(target, args.length ? args : [fixedEpoch], newTarget);
    },
    get(target, property, receiver) {
      return property === "now" ? () => fixedEpoch : Reflect.get(target, property, receiver);
    },
  });
}
