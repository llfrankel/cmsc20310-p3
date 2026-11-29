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
  WETTING --> READY_SOAP:W 1→0 after 2s
  READY_SOAP --> LATHERING:P 0→1
  LATHERING --> LATHERING:P 0→1 restarts 20s
  LATHERING --> LATHER_DONE:20s passed
  LATHER_DONE --> LATHERING:P 0→1 restarts 20s
  LATHER_DONE --> RINSING:W 0→1
  RINSING --> DONE:W 1→0
  DONE --> IDLE:timeout
  READY_SOAP --> NO_SOAP:ERR W 0→1
  NO_SOAP --> READY_SOAP:W 1→0
  LATHERING --> SHORT_LATHER:ERR W 0→1
  SHORT_LATHER --> LATHERING:W 1→0
  WETTING --> SHORT_WET:ERR W 1→0 under 2s
  SHORT_WET --> WETTING:W 0→1
  WETTING --> LONG_WET:ERR after 10s
  LONG_WET --> READY_SOAP:W 1→0
  RINSING --> LONG_RINSE:ERR after 15s
  LONG_RINSE --> DONE:W 1→0
  class NO_WATER,NO_SOAP,SHORT_LATHER,SHORT_WET,LONG_WET,LONG_RINSE errorState
```
