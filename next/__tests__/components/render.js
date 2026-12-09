import { render } from "@testing-library/react"
import { ChakraProvider } from "@chakra-ui/react"

export function renderWithChakra(ui) {
  return render(<ChakraProvider>{ui}</ChakraProvider>)
}
