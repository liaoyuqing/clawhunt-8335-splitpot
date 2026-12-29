/// <reference types="vite/client" />

declare module '*.riot' {
  const wrapper: import('riot').RiotComponentWrapper<any>
  export default wrapper
}
