# Kie AI Sora 2 Integration Guide

This document describes the integration of Kie AI Sora 2 Text-to-Video API into the Merge video generation platform.

## Overview

The system now uses Kie AI's Sora 2 API for high-quality AI video generation. This integration provides:

- **High-quality video generation** using Sora 2 model
- **Flexible aspect ratios** (portrait/landscape)
- **Configurable duration** (10-15 seconds)
- **Watermark removal** option
- **Webhook callbacks** for real-time updates
- **Comprehensive error handling**

## API Integration

### Authentication

All requests to Kie AI require a Bearer token:

```bash
Authorization: Bearer YOUR_KIE_AI_API_KEY
```

### Endpoints Used

1. **Create Task**: `POST https://api.kie.ai/api/v1/jobs/createTask`
2. **Query Status**: `GET https://api.kie.ai/api/v1/jobs/recordInfo`

### Request Format

```json
{
  "model": "sora-2-text-to-video",
  "input": {
    "prompt": "Your video description here...",
    "aspect_ratio": "landscape",
    "n_frames": "10",
    "remove_watermark": true
  },
  "callBackUrl": "https://your-domain.com/api/webhooks/kie-ai/callback"
}
```

### Response Format

```json
{
  "code": 200,
  "msg": "success",
  "data": {
    "taskId": "281e5b0*********************f39b9"
  }
}
```

## Configuration

### Environment Variables

Add these to your `.env` file:

```env
# Kie AI Sora 2 API Configuration
KIE_AI_API_KEY=your-kie-ai-api-key
CALLBACK_URL=https://your-domain.com/api/webhooks/kie-ai/callback
```

### Getting API Key

1. Visit [Kie AI API Key Management](https://kie.ai/api-key)
2. Create or retrieve your API key
3. Add it to your environment variables

## Database Schema Updates

The integration adds new columns to the `video_generation_jobs` table:

```sql
ALTER TABLE public.video_generation_jobs 
ADD COLUMN aspect_ratio TEXT DEFAULT 'landscape',
ADD COLUMN duration TEXT DEFAULT '10',
ADD COLUMN remove_watermark BOOLEAN DEFAULT true;
```

## Frontend Integration

### Video Settings Component

A new `VideoSettings` component allows users to configure:

- **Aspect Ratio**: Portrait (9:16) or Landscape (16:9)
- **Duration**: 10 or 15 seconds
- **Watermark Removal**: Toggle for removing Kie AI watermarks

### Template Usage Dialog

The template usage dialog now includes:

1. **Template Preview**
2. **Video Settings** (new)
3. **Photo Selection**
4. **Scenario Input**

## Backend Integration

### SoraClient Class

The `SoraClient` class handles all Kie AI API interactions:

```python
class SoraClient:
    def generate_video(self, request: Dict[str, Any]) -> Dict[str, Any]
    def get_job_status(self, task_id: str) -> Dict[str, Any]
    def parse_callback_data(self, callback_data: Dict[str, Any]) -> Dict[str, Any]
```

### Webhook Support

The system supports Kie AI webhook callbacks for real-time updates:

- **Endpoint**: `/api/webhooks/kie-ai/callback`
- **Method**: POST
- **Purpose**: Receive task completion notifications

### Job Processing Flow

1. **Create Job**: User submits video generation request
2. **Queue Task**: Job is queued in Celery
3. **Call Kie AI**: Worker calls Kie AI API to create task
4. **Poll Status**: Worker polls for completion (or uses webhooks)
5. **Update Database**: Job status and video URL are updated
6. **Send Notification**: User receives completion notification

## Error Handling

### API Error Codes

| Code | Description | Action |
|------|-------------|---------|
| 200 | Success | Continue processing |
| 400 | Invalid parameters | Return error to user |
| 401 | Authentication failed | Check API key |
| 402 | Insufficient balance | Notify user of billing issue |
| 422 | Validation failed | Return validation error |
| 429 | Rate limit exceeded | Retry with backoff |
| 500 | Server error | Retry or fail gracefully |

### Job Status Mapping

| Kie AI Status | Internal Status | Description |
|---------------|-----------------|-------------|
| `waiting` | `queued` | Task created, waiting to start |
| `processing` | `processing` | Video generation in progress |
| `success` | `completed` | Video generated successfully |
| `fail` | `failed` | Generation failed |

## Usage Examples

### Basic Video Generation

```typescript
const request = {
  templateId: "template-123",
  scenarioText: "A person walking through a beautiful garden",
  aspectRatio: "landscape",
  duration: "10",
  removeWatermark: true
};

const result = await createVideoGenerationJob(userId, request);
```

### With Photo Reference

```typescript
const request = {
  templateId: "template-123",
  scenarioText: "Create a video using my uploaded photo",
  encryptedPhotoId: "photo-456",
  aspectRatio: "portrait",
  duration: "15",
  removeWatermark: true
};
```

## Monitoring and Debugging

### Health Checks

- **API Health**: `GET /health`
- **Webhook Health**: `GET /api/webhooks/kie-ai/callback/health`

### Logging

The system logs:
- API requests and responses
- Job status changes
- Error conditions
- Webhook callbacks

### Common Issues

1. **API Key Issues**
   - Verify `KIE_AI_API_KEY` is set correctly
   - Check API key permissions and balance

2. **Webhook Issues**
   - Ensure `CALLBACK_URL` is publicly accessible
   - Check webhook endpoint is responding correctly

3. **Job Failures**
   - Review error messages in job records
   - Check Kie AI API status and limits

## Performance Considerations

### Rate Limits

- Kie AI has rate limits on API calls
- Implement exponential backoff for retries
- Monitor usage to avoid hitting limits

### Timeouts

- Video generation can take several minutes
- Set appropriate timeouts for polling
- Use webhooks when possible to reduce polling

### Scaling

- Use Celery workers for background processing
- Implement job queues for high volume
- Monitor worker performance and scale as needed

## Security

### API Key Protection

- Store API keys in environment variables
- Never commit keys to version control
- Rotate keys regularly

### Webhook Security

- Validate webhook signatures if available
- Implement rate limiting on webhook endpoints
- Log all webhook calls for monitoring

## Future Enhancements

### Planned Features

1. **Batch Processing**: Generate multiple videos simultaneously
2. **Custom Models**: Support for different Sora models
3. **Advanced Settings**: More granular control over generation
4. **Analytics**: Track generation success rates and performance

### API Improvements

1. **Image Input**: Support for image-to-video generation
2. **Style Transfer**: Apply different artistic styles
3. **Audio Integration**: Add background music or narration

## Support

For issues related to Kie AI integration:

1. Check the [Kie AI Documentation](https://kie.ai/docs)
2. Review error logs in the application
3. Contact Kie AI support for API-specific issues
4. Check the project's GitHub issues for known problems

## Migration Guide

### From Previous Sora Implementation

If migrating from a previous Sora implementation:

1. Update environment variables
2. Run database migrations
3. Update frontend components
4. Test webhook endpoints
5. Verify API key permissions

### Database Migration

```bash
# Apply the new migration
supabase db push

# Or manually run the SQL
psql -f supabase/migrations/20250119000001_add_kie_ai_parameters.sql
```

---

This integration provides a robust, scalable solution for AI video generation using Kie AI's Sora 2 API. The system handles all aspects of the video generation workflow, from user input to final delivery.
