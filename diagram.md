State diagram for washing hands flow.

```mermaid
---
config:
  theme: redux-color
  look: neo
  fontFamily: '''Recursive Variable'', sans-serif'
  themeVariables:
    fontFamily: '''Recursive Variable'', sans-serif'
  layout: elk
---
stateDiagram
  direction TB
  classDef errorState fill:#f8b4b4,stroke:#c0392b,color:#000;
  [*] --> IDLE
  IDLE --> WETTING:W 0→1
  IDLE --> NO_WATER:ERR P 0→1
  NO_WATER --> WETTING:W 0→1
  WETTING --> READY_SOAP:W 1→0 at ≥2s
  WETTING --> SHORT_WET:ERR W 1→0 at <2s
  SHORT_WET --> WETTING:W 0→1
  WETTING --> LONG_WET:ERR 10s in state
  LONG_WET --> READY_SOAP:W 1→0
  READY_SOAP --> LATHERING:P 0→1, timer = 0
  READY_SOAP --> NO_SOAP:ERR W 0→1
  NO_SOAP --> READY_SOAP:W 1→0
  LATHERING --> LATHERING:P 0→1, timer = 0
  LATHERING --> SHORT_LATHER:ERR W 0→1, pause timer
  SHORT_LATHER --> LATHERING:W 1→0, resume timer
  LATHERING --> LATHER_DONE:timer = 20s
  LATHER_DONE --> LATHERING:P 0→1, timer = 0
  LATHER_DONE --> RINSING:W 0→1
  RINSING --> DONE:W 1→0
  RINSING --> LONG_RINSE:ERR 15s in state
  LONG_RINSE --> DONE:W 1→0
  DONE --> WETTING:W 0→1
  DONE --> IDLE:5s in state
  class NO_WATER,NO_SOAP,SHORT_LATHER,SHORT_WET,LONG_WET,LONG_RINSE errorState
```
