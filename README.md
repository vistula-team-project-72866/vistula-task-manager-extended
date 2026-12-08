# Vistula Task Manager Extended

Extended Task Manager with categories, filters and a statistics page. Built with HTML, CSS and JavaScript, Supabase (PostgreSQL + REST API) and GitHub Pages.

- **Student ID:** 72866
- **Application:** https://vistula-team-project-72866.github.io/vistula-task-manager-extended/
- **Statistics page:** https://vistula-team-project-72866.github.io/vistula-task-manager-extended/statistics.html
- **info.json:** https://vistula-team-project-72866.github.io/vistula-task-manager-extended/info.json

## Database structure

Defined in `database.sql`.

**categories**

| Column | Type | Notes |
|--------|------|-------|
| id | BIGINT | Primary key, generated automatically |
| name | TEXT | Required |

**tasks**

| Column | Type | Notes |
|--------|------|-------|
| id | BIGINT | Primary key, generated automatically |
| title | TEXT | Required |
| description | TEXT | Optional |
| completed | BOOLEAN | Default `false` |
| category_id | BIGINT | Foreign key to `categories.id` |

## Relationship between tasks and categories

One-to-many: one category can contain many tasks, and each task belongs to at most one category. `tasks.category_id` is a foreign key referencing `categories.id`. It uses `ON DELETE SET NULL`, so deleting a category keeps its tasks but clears their category. Because the foreign key exists, the REST API can embed the related category in one request with `select=*,categories(name)`.

## Example REST API requests

Base URL: `https://PROJECT_ID.supabase.co/rest/v1` (every request sends the header `apikey: PUBLISHABLE_KEY`).

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/categories?select=*` | All categories |
| POST | `/categories` | Create a category, body `{"name":"Work"}` |
| GET | `/tasks?select=*,categories(name)` | Tasks with their category name |
| GET | `/tasks?category_id=eq.1` | Tasks from category 1 |
| GET | `/tasks?completed=eq.false` | Incomplete tasks |
| PATCH | `/tasks?id=eq.1` | Update a task, e.g. `{"category_id":2}` |

## Pull Requests

- Pull Request I created in my partner's repository (merged): https://github.com/vistula-team-project-76034-lab/vistula-task-manager-extended/pull/1
- Pull Request I received in this repository (merged): https://github.com/vistula-team-project-72866/vistula-task-manager-extended/pull/1
