# StoryVerse v4 Upgrade Guide

## Overview

This guide helps you upgrade from StoryVerse v3 to v4, adding production SaaS features while maintaining backward compatibility.

## Prerequisites

- StoryVerse v3 fully deployed and running
- Supabase project with Realtime enabled
- Database backup (recommended)

## Step 1: Database Migration

```bash
# Generate Prisma client with new models
npm run db:generate

# Push schema changes
npm run db:push

# Or create migration
npm run db:migrate
```

**New Models Added**:
- StoryReview
- PromptTemplate
- CostOptimizationSuggestion
- ExportJob
- WorkspaceApiKey
- WorkspaceSecuritySettings
- DeadLetterJob

## Step 2: Enable Supabase Realtime

1. Go to Supabase Dashboard → Realtime
2. Enable Realtime for your project
3. Configure channels:
   - `workspace:{workspaceId}` - For workspace presence
   - Allow broadcasts for workspace channels

## Step 3: Environment Variables

Add to `.env`:

```env
# Realtime (already configured if using Supabase)
NEXT_PUBLIC_SUPABASE_URL="..."
NEXT_PUBLIC_SUPABASE_ANON_KEY="..."

# Quality Agent (optional - uses default LLM if not set)
QUALITY_AGENT_PROVIDER="perplexity"
QUALITY_AGENT_MODEL="llama-3.1-sonar-large-128k-online"

# Export Storage (for export jobs)
EXPORT_STORAGE_BUCKET="exports"
EXPORT_URL_EXPIRY_HOURS=24
```

## Step 4: Update Dependencies

```bash
npm install
```

No new major dependencies required - uses existing Supabase client.

## Step 5: Deploy Updated Code

1. Deploy frontend (Vercel)
2. Deploy worker (with new repair worker)
3. Deploy any background services

## Step 6: Initialize Default Data

### Create Default Security Settings

For existing workspaces, create default security settings:

```sql
INSERT INTO "WorkspaceSecuritySettings" ("id", "workspaceId", "ipAllowlist", "requireMFA", "sessionTimeout")
SELECT gen_random_uuid(), id, '{}', false, NULL
FROM "Workspace"
WHERE id NOT IN (SELECT "workspaceId" FROM "WorkspaceSecuritySettings");
```

### Run Cost Optimization Analysis

Run the cost optimizer for existing workspaces:

```typescript
// One-time script
import { CostOptimizationAgent } from './src/services/cost-optimizer'
import { prisma } from './src/lib/prisma'

const agent = new CostOptimizationAgent()
const workspaces = await prisma.workspace.findMany()

for (const workspace of workspaces) {
  await agent.analyzeWorkspace(workspace.id)
}
```

## Step 7: Test New Features

### 1. Real-time Collaboration
- Open a story in two browsers
- Edit a scene in one
- Verify presence indicator in the other

### 2. Quality Review
- Complete a story
- Check `/api/workflows/:jobId/review`
- Verify scores and feedback

### 3. AI Editing
- Edit a scene with AI
- Verify lineage is created
- Check that assets are marked for regeneration

### 4. Analytics
- Visit `/workspaces/:id/analytics`
- Verify metrics are displayed
- Check different time periods

### 5. Export
- Request an export
- Verify job is created
- Check export status

## Step 8: Configure Enterprise Features

### API Keys

1. Go to workspace settings
2. Create API key
3. Test API access with key

### Security Settings

1. Configure IP allowlist (if needed)
2. Set MFA requirements (if needed)
3. Configure session timeouts

## Backward Compatibility

### Existing APIs

All existing APIs continue to work:
- ✅ Story creation (now requires workspace)
- ✅ Story retrieval (workspace-scoped)
- ✅ Scene editing
- ✅ Regeneration
- ✅ Approvals
- ✅ Reruns

### Data Migration

- Existing stories: Need workspace assignment
- Migration script can assign to user's default workspace

```typescript
// Migration script
const stories = await prisma.story.findMany({
  where: { workspaceId: null }
})

for (const story of stories) {
  const workspace = await prisma.workspace.findFirst({
    where: { ownerId: story.userId }
  })
  
  if (workspace) {
    await prisma.story.update({
      where: { id: story.id },
      data: { workspaceId: workspace.id }
    })
  }
}
```

## Rollback Plan

If issues occur:

1. **Database**: Restore from backup
2. **Code**: Revert to v3 tag
3. **Environment**: Remove new env vars

## Post-Upgrade Checklist

- [ ] All workspaces have security settings
- [ ] Realtime is working
- [ ] Quality reviews are generating
- [ ] Analytics are populating
- [ ] Export jobs are processing
- [ ] API keys are working
- [ ] Dead letter queue is capturing failures
- [ ] Cost optimizer has run

## Troubleshooting

### Realtime Not Working

- Check Supabase Realtime is enabled
- Verify channel permissions
- Check browser console for errors

### Quality Reviews Not Generating

- Check LLM provider is configured
- Verify story is in COMPLETED status
- Check worker logs for errors

### Analytics Empty

- Verify stories exist in time period
- Check workspace ID is correct
- Ensure usage events are being tracked

### Export Jobs Stuck

- Check background job processor is running
- Verify storage bucket exists
- Check export job status in database

## Support

For issues, check:
- Application logs
- Database logs
- Supabase logs
- Worker logs

## Next Steps

After upgrade:
1. Train users on new features
2. Set up monitoring for new services
3. Configure cost optimization schedules
4. Set up export automation (if needed)
