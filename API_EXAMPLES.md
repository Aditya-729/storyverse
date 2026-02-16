# StoryVerse v4 API Examples

## Approvals

### Approve Workflow Step

```bash
curl -X POST https://api.storyverse.com/api/workflows/{jobId}/approve \
  -H "Authorization: Bearer {token}" \
  -H "Content-Type: application/json"
```

Response:
```json
{
  "message": "Approval granted, workflow continuing",
  "jobId": "job-id"
}
```

### Reject Workflow Step

```bash
curl -X POST https://api.storyverse.com/api/workflows/{jobId}/reject \
  -H "Authorization: Bearer {token}" \
  -H "Content-Type: application/json" \
  -d '{
    "reason": "Story quality does not meet standards"
  }'
```

## Reruns

### Exact Rerun (Reproducible)

```bash
curl -X POST https://api.storyverse.com/api/stories/{storyId}/rerun \
  -H "Authorization: Bearer {token}" \
  -H "Content-Type: application/json" \
  -d '{
    "mode": "exact"
  }'
```

### New Rerun (Current Providers)

```bash
curl -X POST https://api.storyverse.com/api/stories/{storyId}/rerun \
  -H "Authorization: Bearer {token}" \
  -H "Content-Type: application/json" \
  -d '{
    "mode": "new"
  }'
```

## AI Edits

### Rewrite Tone

```bash
curl -X POST https://api.storyverse.com/api/scenes/{sceneId}/ai-edit \
  -H "Authorization: Bearer {token}" \
  -H "Content-Type: application/json" \
  -d '{
    "action": "rewrite_tone",
    "parameters": {
      "tone": "dramatic"
    }
  }'
```

### Shorten Scene

```bash
curl -X POST https://api.storyverse.com/api/scenes/{sceneId}/ai-edit \
  -H "Authorization: Bearer {token}" \
  -H "Content-Type: application/json" \
  -d '{
    "action": "shorten"
  }'
```

### Expand Scene

```bash
curl -X POST https://api.storyverse.com/api/scenes/{sceneId}/ai-edit \
  -H "Authorization: Bearer {token}" \
  -H "Content-Type: application/json" \
  -d '{
    "action": "expand"
  }'
```

### Change Style

```bash
curl -X POST https://api.storyverse.com/api/scenes/{sceneId}/ai-edit \
  -H "Authorization: Bearer {token}" \
  -H "Content-Type: application/json" \
  -d '{
    "action": "change_style",
    "parameters": {
      "style": "cinematic"
    }
  }'
```

## Analytics

### Get Workspace Analytics

```bash
curl -X GET "https://api.storyverse.com/api/workspaces/{workspaceId}/analytics?days=30" \
  -H "Authorization: Bearer {token}"
```

Response:
```json
{
  "period": {
    "days": 30,
    "since": "2024-01-01T00:00:00Z",
    "until": "2024-01-31T23:59:59Z"
  },
  "stories": {
    "total": 45,
    "perDay": {
      "2024-01-01": 2,
      "2024-01-02": 3
    }
  },
  "video": {
    "totalMinutes": 125.5,
    "averageMinutesPerStory": 2.8
  },
  "quality": {
    "averageScore": 8.2,
    "reviewedStories": 40,
    "totalStories": 45
  },
  "approvals": {
    "averageDelayMinutes": 15.5,
    "totalApprovals": 30
  },
  "regenerations": {
    "total": 12,
    "averagePerStory": 0.27
  }
}
```

## Export

### Request Export

```bash
curl -X POST https://api.storyverse.com/api/workspaces/{workspaceId}/export \
  -H "Authorization: Bearer {token}" \
  -H "Content-Type: application/json" \
  -d '{
    "format": "json"
  }'
```

Response:
```json
{
  "id": "export-job-id",
  "status": "PENDING",
  "message": "Export job created. Download link will be available when processing completes."
}
```

### Check Export Status

```bash
curl -X GET https://api.storyverse.com/api/export-jobs/{exportJobId} \
  -H "Authorization: Bearer {token}"
```

## Quality Review

### Get Story Review

```bash
curl -X GET https://api.storyverse.com/api/workflows/{jobId}/review \
  -H "Authorization: Bearer {token}"
```

Response:
```json
{
  "id": "review-id",
  "scores": {
    "coherence": 8.5,
    "pacing": 7.0,
    "character": 9.0,
    "continuity": 8.0,
    "narration": 8.5,
    "overall": 8.2
  },
  "feedback": "Overall, the story is well-structured...",
  "suggestedEdits": [
    {
      "sceneId": "scene-id",
      "suggestion": "Consider adding more detail about...",
      "reason": "Improves coherence"
    }
  ],
  "createdAt": "2024-01-15T10:00:00Z"
}
```

## Cost Optimizations

### Get Optimization Suggestions

```bash
curl -X GET https://api.storyverse.com/api/workspaces/{workspaceId}/optimizations \
  -H "Authorization: Bearer {token}"
```

Response:
```json
{
  "suggestions": [
    {
      "id": "suggestion-id",
      "type": "provider_switch",
      "title": "High cost detected for story: ...",
      "description": "This workflow cost $0.25. Consider switching to a cheaper provider.",
      "estimatedSavings": 0.075,
      "metadata": {
        "eventId": "event-id",
        "stepType": "GENERATE_IMAGE",
        "cost": 0.25
      },
      "createdAt": "2024-01-15T10:00:00Z"
    }
  ]
}
```

## Prompt Templates

### Create Template

```bash
curl -X POST https://api.storyverse.com/api/prompt-templates \
  -H "Authorization: Bearer {token}" \
  -H "Content-Type: application/json" \
  -d '{
    "workspaceId": "workspace-id",
    "name": "Adventure Story Template",
    "description": "Template for adventure stories",
    "basePrompt": "Create an adventure story about {topic} with {characterCount} characters",
    "variables": {
      "topic": "string",
      "characterCount": "number"
    },
    "tags": ["adventure", "fiction"]
  }'
```

### List Templates

```bash
curl -X GET "https://api.storyverse.com/api/prompt-templates?workspaceId={workspaceId}&tag=adventure" \
  -H "Authorization: Bearer {token}"
```

## API Keys

### Create API Key

```bash
curl -X POST https://api.storyverse.com/api/workspaces/{workspaceId}/api-keys \
  -H "Authorization: Bearer {token}" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Production API Key",
    "scopes": ["read", "write"],
    "expiresAt": "2025-12-31T23:59:59Z"
  }'
```

Response:
```json
{
  "id": "key-id",
  "name": "Production API Key",
  "apiKey": "sv_abc123...",
  "scopes": ["read", "write"],
  "expiresAt": "2025-12-31T23:59:59Z",
  "createdAt": "2024-01-15T10:00:00Z",
  "warning": "Save this API key now. It will not be shown again."
}
```

### Use API Key

```bash
curl -X GET https://api.storyverse.com/api/stories \
  -H "Authorization: Bearer sv_abc123..."
```

## Security Settings

### Update Security Settings

```bash
curl -X PATCH https://api.storyverse.com/api/workspaces/{workspaceId}/security \
  -H "Authorization: Bearer {token}" \
  -H "Content-Type: application/json" \
  -d '{
    "ipAllowlist": ["192.168.1.0/24", "10.0.0.0/8"],
    "requireMFA": true,
    "sessionTimeout": 60
  }'
```

## Admin Endpoints

### Get Dead Letter Jobs

```bash
curl -X GET "https://api.storyverse.com/api/admin/dead-letters?errorType=fatal&limit=50" \
  -H "Authorization: Bearer {admin-token}"
```

Response:
```json
{
  "deadLetters": [
    {
      "id": "dl-job-id",
      "workflowJobId": "job-id",
      "stepId": "step-id",
      "error": "Fatal error message",
      "errorType": "fatal",
      "retryCount": 2,
      "metadata": {
        "stepType": "GENERATE_IMAGE",
        "sceneId": "scene-id",
        "traceId": "trace-id"
      },
      "createdAt": "2024-01-15T10:00:00Z"
    }
  ]
}
```
