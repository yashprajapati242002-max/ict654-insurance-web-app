# ICT654 Insurance Web App

ICT654 IT Capstone Project (SISTC).

A web application for a third-party insurance intermediary that places customers with several insurers. It replaces scattered Excel renewal records with one shared system, so customer and policy knowledge no longer depends on individual staff, and it finds new business (leads) in the intermediary's own data.

## Team

| Name | Role |
|---|---|
| Yash Natvarbhai Prajapati | Group leader, project manager, backend |
| Mohammed Ashraf Ali | Frontend and UX |
| Abdul Sami Md | Data, import and testing |

## Planned stack

- **Frontend:** React (`client/`)
- **Backend:** Node.js with Express (`server/`)
- **Database:** MongoDB

## Repository layout

| Folder | Contents |
|---|---|
| `client/` | React frontend |
| `server/` | Express API and database models |
| `data/` | **Fake** Australian development data only |
| `docs/` | Design documents, diagrams and meeting notes |

## Data and privacy rules

- The client's original spreadsheet is **never** committed to this repository. Excel files are blocked by `.gitignore`.
- Development and testing use only the fake Australian dataset generated from the original.
- Never paste real customer names, phone numbers, number plates or premiums into code, issues, commits or screenshots.

## Workflow

- Tasks are tracked on our Trello board; card numbers match the Gantt chart IDs (e.g. `2.3`).
- Scrum in two-week sprints.
- Work on a branch named after the task (e.g. `2.3-database-schema`) and open a pull request into `main`.
- Commit messages start with the task ID, e.g. `2.3: add policy model`.
