export function isReadingLatest(scrollTop: number, scrollHeight: number, clientHeight: number) {
  return scrollHeight - clientHeight - scrollTop <= 24;
}