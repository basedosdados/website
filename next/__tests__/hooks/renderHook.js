import { render } from "@testing-library/react"

// @testing-library/react 12 (React 17) não tem renderHook.
export function renderHook(hook, { initialProps, wrapper: Wrapper } = {}) {
  const result = { current: undefined }

  function Probe({ props }) {
    result.current = hook(props)
    return null
  }

  const element = (props) => (Wrapper ? <Wrapper><Probe props={props} /></Wrapper> : <Probe props={props} />)
  const utils = render(element(initialProps))

  return {
    result,
    rerender: (props) => utils.rerender(element(props)),
    unmount: utils.unmount,
  }
}
