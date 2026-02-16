# StoryVerse v3 - Collaboration, Approvals, Reproducibility & Self-Healing

## Overview

StoryVerse v3 transforms the platform into a collaborative, auditable, reproducible, and self-healing AI media workflow system with human-in-the-loop control.

## ✅ Completed Features

### 1. Workspaces & Team Collaboration

- **Workspace Model**: Organizations for grouping stories and team members
- **WorkspaceMember Model**: Role-based access control (OWNER, EDITOR, VIEWER)
- **Story Workspace Assignment**: All stories belong to a workspace
- **Permission System**: Role-based permissions for all operations
- **Workspace APIs**: Full CRUD for workspaces and members

**APIs**:
- `GET /api/workspaces` - List user's workspaces
- `POST /api/workspaces` - Create workspace
- `GET /api/workspaces/:id` - Get workspace details
- `GET /api/workspaces/:id/usage` - Workspace usage stats

**Frontend**: `/workspaces` and `/workspaces/[id]` pages

### 2. Human-in-the-Loop Approval Checkpoints

- **Blocking Workflow Steps**: `WAIT_FOR_STORY_REVIEW` and `WAIT_FOR_ASSET_APPROVAL`
- **Workflow Pause**: Workflow automatically pauses at approval checkpoints
- **Approval APIs**: Approve or reject workflow steps
- **Audit Trail**: All approvals/rejections are logged

**APIs**:
- `POST /api/workflows/:jobId/approve` - Approve pending step
- `POST /api/workflows/:jobId/reject` - Reject with reason

**Workflow Integration**: Approval steps are real workflow steps, not UI flags

### 3. Deterministic & Reproducible Reruns

- **Provider Tracking**: Store LLM provider, model, image provider, TTS provider
- **Prompt Hashing**: SHA256 hash of topic + provider + model for exact reproducibility
- **Adapter Versions**: Track versions of all adapters
- **Rerun Modes**: 
  - `exact` - Use same providers/models/versions
  - `new` - Use current defaults

**API**: `POST /api/stories/:id/rerun` with `{ mode: "exact" | "new" }`

**Database Fields**:
- `Story.promptHash`
- `Story.llmProvider`, `Story.llmModel`
- `Story.imageProvider`, `Story.ttsProvider`
- `Story.adapterVersions` (JSON)

### 4. Asset Lineage & Provenance Graph

- **AssetLineage Model**: Tracks parent-child relationships between assets
- **Lineage Reasons**: REGENERATED, EDITED, MERGED, RERUN
- **Automatic Tracking**: Lineage created on regeneration, editing, merging
- **Lineage API**: Get full derivation chain

**API**: `GET /api/assets/:id/lineage`

**Returns**:
- Parents (what this asset was derived from)
- Children (what was derived from this asset)
- Full chain (complete derivation history)

### 5. Repair & Self-Healing Worker

- **Repair Worker**: Separate worker process for self-healing
- **Stuck Step Detection**: Finds steps RUNNING longer than threshold (30 min)
- **Missing Asset Detection**: Finds DONE steps with missing assets
- **Retryable Failures**: Automatically retries failed steps under retry limit
- **Selective Repair**: Only repairs broken steps, never restarts entire workflow

**Command**: `npm run worker:repair`

**Features**:
- Scans every minute
- Resets stuck RUNNING steps to PENDING
- Retries FAILED steps (if attempts < 2)
- Marks DONE steps with missing assets as DIRTY

### 6. Multimodal Search UI

- **Search Page**: `/search` with three search modes
- **Text Search**: Free-text query search
- **Image Search**: Upload image to find similar content
- **Audio Search**: Upload audio to find similar content
- **Results Display**: Grouped by story with similarity scores

**Frontend**: Complete search interface with file uploads

### 7. Provider Routing

- **ProviderRouter Class**: Generic router for all AI services
- **Health-Based Routing**: Selects providers based on health checks
- **Quota-Aware**: Considers remaining quota
- **Latency-Aware**: Tracks and considers latency
- **Workspace Overrides**: Per-workspace provider preferences
- **Automatic Fallback**: Falls back to next provider on failure

**Implementation**: `src/lib/providers.ts`

**Ready for Integration**: Can be integrated into LLM, Image, and TTS adapters

### 8. Workspace-Level Quotas

- **WorkspaceQuota Model**: Separate quota tracking per workspace
- **WorkspaceUsageEvent Model**: Usage events aggregated by workspace
- **Quota APIs**: View workspace usage and quotas
- **Flexible Limits**: JSON-based quota configuration

**API**: `GET /api/workspaces/:id/usage`

### 9. Audit Log

- **AuditLog Model**: Complete audit trail
- **Action Tracking**: Logs approvals, regenerations, edits, reruns, deletions, share creation
- **Metadata**: JSON metadata for each action
- **Actor Tracking**: Who performed each action

**Implementation**: `src/lib/audit.ts`

**Logged Actions**:
- `workflow.approved`
- `workflow.rejected`
- `story.rerun`
- `scene.regenerated`
- `scene.edited`
- `story.shared`
- And more...

### 10. Workflow Engine Upgrades

- **Blocking Steps**: Support for steps that pause workflow
- **Approval States**: `WAITING_APPROVAL` and `REJECTED` statuses
- **Resumable Approvals**: Workflow resumes when approved
- **Lineage Hooks**: Automatic lineage creation during asset generation
- **Provider Tracking**: Stores provider info during generation
- **Repair Re-entry**: Workflow engine handles repair worker re-entry

**New Step Types**:
- `WAIT_FOR_STORY_REVIEW`
- `WAIT_FOR_ASSET_APPROVAL`

**New Statuses**:
- `WAITING_APPROVAL`
- `REJECTED`

### 11. Frontend Pages

- **`/workspaces`**: List and create workspaces
- **`/workspaces/[id]`**: Workspace details, members, stories
- **`/search`**: Multimodal search interface
- **`/workflows/[jobId]`**: Workflow timeline, step details, approval actions

## 🔧 Technical Implementation

### Database Schema

**New Models**:
- `Workspace` - Team workspaces
- `WorkspaceMember` - Member roles
- `WorkspaceQuota` - Workspace-level quotas
- `WorkspaceUsageEvent` - Workspace usage tracking
- `AssetLineage` - Asset relationships
- `AuditLog` - Action audit trail

**Enhanced Models**:
- `Story` - Added `workspaceId`, provider tracking fields
- `WorkflowStep` - Added `WAITING_APPROVAL`, `REJECTED` statuses
- `WorkflowStepType` - Added approval step types

### Workflow Engine

- Approval step handlers
- Lineage creation hooks
- Provider tracking during generation
- Repair worker compatibility

### Services

- ProviderRouter ready for integration
- Audit logging integrated
- Lineage tracking integrated
- Workspace permission checks

## 📋 Migration Guide

1. **Run Prisma Migrations**:
   ```bash
   npm run db:push
   ```

2. **Create Default Workspaces**:
   - Existing users need default workspaces
   - Migration script can create these

3. **Enable Approval Steps** (Optional):
   ```env
   ENABLE_STORY_REVIEW=true
   ```

4. **Start Repair Worker**:
   ```bash
   npm run worker:repair
   ```

## 🎯 Key Improvements

1. **Collaborative**: Multi-user workspaces with role-based access
2. **Controlled**: Human-in-the-loop approvals
3. **Reproducible**: Exact reruns with provider/model tracking
4. **Traceable**: Complete asset lineage and audit trail
5. **Self-Healing**: Automatic repair of stuck/failed steps
6. **Searchable**: Production-ready multimodal search UI
7. **Flexible**: Provider routing with workspace overrides

## 🔮 Future Enhancements

- Real-time collaboration features
- Advanced approval workflows
- Version control for stories
- Branching and merging
- Advanced provider analytics
- Cost optimization recommendations

## 📚 Documentation Files

- `WORKSPACES.md` - Workspace management guide
- `APPROVALS.md` - Approval workflow guide
- `RERUNS_AND_REPRODUCIBILITY.md` - Reproducibility features
- `LINEAGE.md` - Asset lineage documentation
- `REPAIR_WORKER.md` - Self-healing worker guide
