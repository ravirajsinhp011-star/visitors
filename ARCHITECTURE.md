# Architecture
**Why this stack:** React gives three clean views (visitor, display, admin) from one codebase; Express is small and easy to explain; MySQL fits the user's phpMyAdmin tooling and relations (visitor → photos); polling (3 s) is simpler and more robust on smart-TV browsers than WebSockets.

```mermaid
flowchart LR
  V[Visitor phone /] -->|POST /api/upload| API[Express API]
  A[Admin /admin] -->|JWT| API
  TV[TV /display] -->|poll /api/slideshow| API
  API --> DB[(MySQL)]
  API --> FS[(uploads/ folder)]
```
```mermaid
sequenceDiagram
  Visitor->>API: name, email, consent, photos
  API->>API: validate size/count/bytes
  API->>DB: upsert visitor, insert photos
  TV->>API: poll ?after=lastId
  API-->>TV: new photos + visitor's earlier photos
  TV->>TV: queue and play for N seconds
```
## Data model
```mermaid
erDiagram
  visitors ||--o{ photos : has
  visitors { int id PK  string name  string email UK  int visits  timestamp last_visit }
  photos { int id PK  int visitor_id FK  string filename  enum status  datetime consent_at }
  settings { string k PK  string v }
```
