let workerFns: Array<() => unknown> = []

export function registerWorker(fn: () => unknown) {
  workerFns.push(fn)
  return fn
}

export function startAllWorkers() {
  return workerFns.map((fn) => fn())
}

export function resetWorkerRegistry() {
  workerFns = []
}
