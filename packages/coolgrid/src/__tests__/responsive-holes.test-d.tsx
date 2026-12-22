/** `null` in a responsive array keeps the value of the breakpoint before it. */
import { Col, Container, Row } from '../index'

const _grid = (
  <Container columns={[4, null, 12]} gap={[8, null, 16]}>
    <Row gutter={[0, null, 8]}>
      <Col size={[12, null, 6]} />
    </Row>
  </Container>
)
// @ts-expect-error — not a size
const _wrong = <Col size={[12, null, true]} />
