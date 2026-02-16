# API Reference - All Endpoints

Complete list of all API endpoints in StoryVerse.

## Base URL

- **Local**: `http://localhost:3000`
- **Production**: `https://your-project.vercel.app`

## Authentication

Most endpoints require authentication. Include the session cookie or use workspace API keys.

---

## 📚 Stories

### `GET /api/stories`
List all stories for the authenticated user.

**Response:**
```json
[
  {
    "id": "story-id",
    "topic": "A brave knight",
    "title": "The Quest",
    "status": "PROCESSING",
    "progress": {
      "totalScenes": 5,
      "completedScenes": 2,
      "percentage": 40
    }
  }
]
```

### `POST /api/stories`
Create a new story.

**Request:**
```json
{
  "topic": "A brave knight's quest",
  "workspaceId": "workspace-id" // Optional
}
```

**Response:**
```json
{
  "id": "story-id",
  "topic": "A brave knight's quest",
  "status": "QUEUED",
  "createdAt": "2024-01-01T00:00:00Z"
}
```

### `GET /api/stories/:id`
Get story details.

### `PATCH /api/stories/:id`
Update story.

### `DELETE /api/stories/:id`
Delete story.

### `POST /api/stories/:id/rerun`
Rerun a story (deterministic or new).

**Request:**
```json
{
  "mode": "exact" // or "new"
}
```

### `POST /api/stories/:id/share`
Create a share link.

**Response:**
```json
{
  "token": "share-token",
  "url": "https://your-domain.com/s/share-token",
  "expiresAt": "2024-12-31T23:59:59Z"
}
```

---

## 👥 Workspaces

### `GET /api/workspaces`
List user's workspaces.

### `POST /api/workspaces`
Create a workspace.

**Request:**
```json
{
  "name": "My Workspace"
}
```

### `GET /api/workspaces/:id`
Get workspace details.

### `PATCH /api/workspaces/:id`
Update workspace.

### `DELETE /api/workspaces/:id`
Delete workspace.

### `GET /api/workspaces/:id/usage`
Get workspace usage statistics.

**Query params:**
- `days` (optional): Number of days (default: 30)

**Response:**
```json
{
  "totalEvents": 150,
  "totalCost": 12.50,
  "byStepType": {
    "GENERATE_STORY": 10,
    "GENERATE_IMAGE": 50,
    "GENERATE_AUDIO": 50,
    "GENERATE_SCENE_VIDEO": 30,
    "MERGE_FINAL_VIDEO": 10
  },
  "events": [...]
}
```

### `GET /api/workspaces/:id/limits`
Get workspace quota limits.

**Response:**
```json
{
  "limits": {
    "stories": 100,
    "scenes": 500,
    "audioSeconds": 3000
  },
  "current": {
    "stories": 5,
    "scenes": 25,
    "audioSeconds": 150
  },
  "permissions": {
    "canCreate": true,
    "canEdit": true,
    "canDelete": false,
    "canApprove": true,
    "canRegenerate": true,
    "canView": true
  }
}
```

### `GET /api/workspaces/:id/api-keys`
List workspace API keys.

### `POST /api/workspaces/:id/api-keys`
Create workspace API key.

**Request:**
```json
{
  "name": "Production Key",
  "scopes": ["read", "write"],
  "expiresAt": "2024-12-31T23:59:59Z" // Optional
}
```

**Response:**
```json
{
  "id": "key-id",
  "name": "Production Key",
  "apiKey": "sv_xxxxxxxxxxxxx", // Only shown once!
  "scopes": ["read", "write"],
  "warning": "Save this API key now. It will not be shown again."
}
```

### `GET /api/workspaces/:id/export`
Export workspace data.

**Query params:**
- `format`: `json` or `csv`

---

## 🔄 Workflows

### `GET /api/workflows/:jobId`
Get workflow job details.

**Response:**
```json
{
  "id": "job-id",
  "status": "RUNNING",
  "storyId": "story-id",
  "steps": [
    {
      "id": "step-id",
      "stepType": "GENERATE_STORY",
      "status": "DONE",
      "attempts": 1
    }
  ],
  "pendingApprovals": [
    {
      "stepId": "step-id",
      "stepType": "WAIT_FOR_STORY_REVIEW",
      "createdAt": "2024-01-01T00:00:00Z"
    }
  ]
}
```

### `POST /api/workflows/:jobId/approve`
Approve a workflow step.

**Request:**
```json
{
  "stepId": "step-id",
  "comment": "Looks good!" // Optional
}
```

### `POST /api/workflows/:jobId/reject`
Reject a workflow step.

**Request:**
```json
{
  "stepId": "step-id",
  "reason": "Needs improvement"
}
```

### `GET /api/workflows/:jobId/logs`
Get workflow logs and audit trail.

### `POST /api/workflows/:jobId/retry-step`
Retry a failed step.

**Request:**
```json
{
  "stepId": "step-id"
}
```

---

## 🎬 Scenes

### `GET /api/scenes/:id`
Get scene details.

### `PATCH /api/scenes/:id`
Update scene.

### `POST /api/scenes/:id/ai-edit`
AI edit a scene.

**Request:**
```json
{
  "action": "rewrite_tone", // or "shorten", "expand", "change_style", "change_character"
  "parameters": {
    "tone": "humorous" // Optional, depends on action
  }
}
```

### `POST /api/scenes/:id/regenerate`
Regenerate scene assets.

---

## 🔍 Search

### `POST /api/search/by-text`
Text search.

**Request:**
```json
{
  "query": "knight quest",
  "workspaceId": "workspace-id" // Optional
}
```

### `POST /api/search/by-image`
Image search.

**Request:**
```json
{
  "image": "base64-encoded-image",
  "workspaceId": "workspace-id" // Optional
}
```

### `POST /api/search/by-audio`
Audio search.

**Request:**
```json
{
  "audio": "base64-encoded-audio",
  "workspaceId": "workspace-id" // Optional
}
```

---

## 📦 Assets

### `GET /api/assets/:id/lineage`
Get asset lineage graph.

**Response:**
```json
{
  "asset": {
    "id": "asset-id",
    "type": "IMAGE",
    "publicUrl": "https://..."
  },
  "parents": [
    {
      "asset": {...},
      "reason": "REGENERATED"
    }
  ],
  "derived": [
    {
      "asset": {...},
      "reason": "EDITED"
    }
  ]
}
```

---

## 🌐 Public

### `GET /api/public/stories/:token`
Get public story (no auth required).

**Response:**
```json
{
  "topic": "A brave knight",
  "title": "The Quest",
  "fullStoryText": "...",
  "finalVideoUrl": "https://...",
  "scenes": [
    {
      "order": 1,
      "narration": "...",
      "durationSeconds": 5,
      "assets": [...]
    }
  ]
}
```

---

## 🔔 Webhooks

### `GET /api/webhooks`
List user's webhooks.

### `POST /api/webhooks`
Create webhook.

**Request:**
```json
{
  "url": "https://your-app.com/webhook",
  "event": "story.completed", // or "story.failed"
  "secret": "optional-secret"
}
```

---

## 🏥 Health

### `GET /api/health`
Health check endpoint (no auth required).

**Response:**
```json
{
  "status": "healthy",
  "timestamp": "2024-01-01T00:00:00.000Z",
  "services": {
    "database": "connected"
  }
}
```

---

## 📊 Dashboard

### `GET /api/dashboard/quota`
Get user quota status.

### `GET /api/dashboard/usage`
Get user usage statistics.

---

## 🔐 Admin

### `GET /api/admin/dead-letters`
List dead letter jobs (admin only).

### `GET /api/admin/usage`
Get system-wide usage (admin only).

---

## Error Responses

All endpoints return errors in this format:

```json
{
  "error": "Error message",
  "details": {} // Optional, for validation errors
}
```

**Status Codes:**
- `200` - Success
- `201` - Created
- `400` - Bad Request (validation error)
- `401` - Unauthorized
- `403` - Forbidden (insufficient permissions)
- `404` - Not Found
- `500` - Internal Server Error

---

## Rate Limiting

Currently no rate limiting. Consider adding for production.

---

## API Keys

Workspace API keys can be used instead of session cookies:

```bash
curl -H "Authorization: Bearer sv_xxxxxxxxxxxxx" \
  https://your-domain.com/api/stories
```

**Scopes:**
- `read` - Can read resources
- `write` - Can create/update resources
- `admin` - Full access

---

For implementation details, see [API_GUIDE.md](API_GUIDE.md).
