// Schedule each visible change against the original deadline, including after sleep.
export function startCountdown(
  end: number,
  show: (seconds: number) => void,
  expire: () => void,
) {
  let timer: ReturnType<typeof setTimeout>;
  let stopped = false;
  const stop = () => {
    stopped = true;
    clearTimeout(timer);
  };
  const refresh = () => {
    if (stopped) return;
    clearTimeout(timer);
    const remaining = end - Date.now();
    if (remaining <= 0) {
      stop();
      expire();
      return;
    }
    show(Math.ceil(remaining / 1000));
    timer = setTimeout(refresh, remaining % 1000 || 1000);
  };
  refresh();
  return { refresh, stop };
}
