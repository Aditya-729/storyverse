# StoryVerse v2 - New Features

This document outlines all the new features added in StoryVerse v2.

## 🔐 Authentication & User Management

- **Supabase Auth Integration**: Full authentication system using Supabase Auth
- **User Sessions**: Secure session handling in Next.js App Router
- **User Ownership**: All stories are scoped to authenticated users
- **Protected APIs**: All story APIs require authentication

## 🌍 Public Sharing

- **Share Links**: Generate unique, secure share links for stories
- **Public Pages**: Read-only public pages at `/s/[token]`
- **Expiration**: Optional expiration dates for share links
- **No Auth Required**: Public pages don't require login

**API**: `POST /api/stories/:id/share` - Create a share link

## 📊 Usage Limits & Quotas

- **Per-User Quotas**: Configurable limits for stories, scenes, and audio
- **Monthly Reset**: Quotas automatically reset monthly
- **Flexible Limits**: JSON-based quota configuration (no schema changes needed)
- **Enforcement**: Automatic quota checking before story creation

**API**: `GET /api/dashboard/quota` - View current quota usage

## 💸 Cost & Usage Tracking

- **Usage Events**: Track every AI service call
- **Cost Estimation**: Estimated costs per operation
- **Usage Statistics**: Dashboard showing usage by step type
- **Admin Dashboard**: Internal endpoint for admin usage analytics

**API**: 
- `GET /api/dashboard/usage` - User usage stats
- `GET /api/admin/usage` - Admin usage analytics

## 🧠 Multimodal Search & Indexing

- **Image Search**: Search stories by uploading an image
- **Text Search**: Search stories by text query
- **Audio Search**: Search stories by uploading audio
- **Automatic Indexing**: All generated assets are automatically indexed
- **Similarity Scores**: Results include similarity scores

**APIs**:
- `POST /api/search/by-image` - Search by image
- `POST /api/search/by-text` - Search by text
- `POST /api/search/by-audio` - Search by audio

## 🔄 Partial Scene Regeneration

- **Selective Regeneration**: Regenerate only specific steps (IMAGE, AUDIO, VIDEO)
- **Asset Archiving**: Old assets are archived (not deleted) for audit trail
- **Workflow Integration**: Regeneration integrates seamlessly with workflow engine
- **No Data Loss**: Previous assets preserved

**API**: `POST /api/scenes/:id/regenerate` - Regenerate scene assets

## ✍️ Editable Storyboard

- **Edit Scenes**: Modify narration, visual prompts, and duration
- **Dirty Step Tracking**: Edited fields automatically mark affected steps as DIRTY
- **Regeneration Trigger**: After editing, trigger regeneration of affected assets
- **Real-time Updates**: Changes reflect immediately

**API**: `PATCH /api/scenes/:id` - Update scene

## 🧪 Workflow Versioning

- **Version Tracking**: Every story and workflow job tracks workflow version
- **Resume Compatibility**: Workflow engine handles version differences
- **Future-Proof**: Enables workflow logic updates without breaking existing jobs

## 🔔 Webhooks

- **Event Notifications**: Receive webhooks when stories complete or fail
- **Secure Signatures**: Optional webhook signature verification
- **Multiple Events**: Support for `story.completed` and `story.failed`
- **Webhook Management**: Full CRUD for webhooks via API

**APIs**:
- `GET /api/webhooks` - List webhooks
- `POST /api/webhooks` - Create webhook
- `DELETE /api/webhooks/:id` - Delete webhook

## 📈 Observability

- **Structured Logging**: All workflow events are logged with context
- **Trace IDs**: Every workflow job has a unique trace ID
- **Log Propagation**: Trace IDs propagate through all logs
- **Production Ready**: Structured JSON logs for production logging services

**Log Events**:
- Job start/resume/complete/failure
- Step start/complete/retry/failure

## 🛡 Content Moderation

- **Pre-Generation Check**: Content is moderated before story generation
- **Keyword Filtering**: Basic keyword-based filtering
- **OpenAI Moderation**: Optional integration with OpenAI moderation API
- **Status Tracking**: Moderation status stored on story

## ⚙️ LLM Provider Improvements

- **Fallback Support**: Automatic fallback to secondary provider on failure
- **Retry with Backoff**: Exponential backoff retry logic
- **Multiple Providers**: Support for OpenAI and Perplexity AI
- **Provider Abstraction**: Easy to add new providers

## 🖥 Frontend Improvements

### New Pages

- **`/dashboard`**: User dashboard with usage stats and quota
- **`/settings`**: Webhook management and settings
- **`/stories/[id]/edit`**: Edit storyboard (narration, prompts, duration)
- **`/s/[token]`**: Public share page (read-only)

### Enhanced Features

- **Real-time Progress**: Polling for story progress
- **Quota Display**: Visual quota usage indicators
- **Usage Analytics**: Usage statistics and cost tracking
- **Webhook Management**: Create and manage webhooks from UI

## 🧪 Testing

New integration tests for:
- Public share links
- Partial scene regeneration
- Resume after worker crash
- Quota enforcement
- Webhook delivery

## 📚 Database Schema Updates

### New Models

- **StoryShare**: Public share links
- **UsageQuota**: Per-user quota tracking
- **UsageEvent**: Usage and cost tracking
- **Webhook**: Webhook configurations

### Enhanced Models

- **Story**: Added `workflowVersion`, `moderationStatus`, `moderationResult`
- **Asset**: Added `indexId` (for multimodal search), `isArchived` (for regeneration)
- **WorkflowJob**: Added `workflowVersion`, `traceId`
- **WorkflowStep**: Added `DIRTY` status for regeneration
- **User**: Added `supabaseId` for auth integration

## 🔧 Configuration

### New Environment Variables

```env
# Auth
NEXT_PUBLIC_SUPABASE_URL="..."
NEXT_PUBLIC_SUPABASE_ANON_KEY="..."

# LLM Fallback
LLM_FALLBACK_PROVIDER="perplexity"
PERPLEXITY_API_KEY="..."

# Multimodal
MULTIMODAL_PROVIDER="mock"

# Moderation
OPENAI_MODERATION_API_KEY="..."

# App URL
NEXT_PUBLIC_APP_URL="http://localhost:3000"
```

## 🚀 Migration Guide

1. **Run Prisma Migrations**: 
   ```bash
   npm run db:push
   ```

2. **Set Up Supabase Auth**:
   - Enable Authentication in Supabase dashboard
   - Configure email/password provider
   - Set up redirect URLs

3. **Update Environment Variables**:
   - Add new variables from `.env.example`
   - Configure multimodal provider (or use mock)
   - Set up moderation API key (optional)

4. **Update Frontend**:
   - Add auth pages (sign up/sign in) if needed
   - Update existing pages to use auth

## 📖 API Documentation

See individual API route files for detailed documentation:
- `/api/stories` - Story management (now requires auth)
- `/api/stories/:id/share` - Share link creation
- `/api/scenes/:id` - Scene editing
- `/api/scenes/:id/regenerate` - Partial regeneration
- `/api/search/*` - Multimodal search
- `/api/webhooks` - Webhook management
- `/api/dashboard/*` - Dashboard data

## 🎯 Key Improvements

1. **Multi-tenant**: Full user isolation and access control
2. **Searchable**: Multimodal search across all generated content
3. **Auditable**: Complete usage tracking and cost estimation
4. **Resumable**: Enhanced resume logic with versioning
5. **Editable**: Edit and regenerate individual scenes
6. **Observable**: Structured logging and trace IDs
7. **Secure**: Content moderation and quota enforcement
8. **Reliable**: Fallback providers and retry logic

## 🔮 Future Enhancements

- Real-time updates via WebSockets
- Advanced multimodal search with Mino stack
- More LLM providers (Anthropic, etc.)
- Video quality options
- Batch operations
- API rate limiting
- Advanced analytics dashboard
