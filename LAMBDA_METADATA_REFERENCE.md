# S3 Event Handler - Metadata Reference

## How Metadata is Sent from Frontend

When uploading a file with a folder ID, the metadata is structured as:

```javascript
metadata = {
  'assetid': '1234567890-filename',
  's3url': 'https://bucket.s3.region.amazonaws.com/workspace/asset.jpg',
  'filename': 'filename.jpg',
  'filesize': '12345',
  'filetype': 'image/jpeg',
  'uploadedby': 'user-id',
  'uploadedat': '2026-01-18T12:00:00.000Z',
  'workspaceid': 'workspace-id',
  'folderid': '["folder-id-here"]'  // ← JSON stringified array
}
```

## How to Read Metadata in Lambda (S3 Event)

AWS S3 automatically adds `x-amz-meta-` prefix to all custom metadata keys.

### Option 1: Read from S3 Event Object
```typescript
// In your s3EventHandler.ts
export const handler = async (event: S3Event) => {
  const record = event.Records[0];
  const s3Object = record.s3.object;
  
  // Metadata is NOT available in the event object!
  // You need to call GetObjectCommand to retrieve metadata
};
```

### Option 2: Get Object with Metadata (RECOMMENDED)
```typescript
import { S3Client, GetObjectCommand } from "@aws-sdk/client-s3";

export const handler = async (event: S3Event) => {
  const record = event.Records[0];
  const bucket = record.s3.bucket.name;
  const key = decodeURIComponent(record.s3.object.key.replace(/\+/g, ' '));
  
  const s3Client = new S3Client({ region: process.env.AWS_REGION });
  
  const command = new GetObjectCommand({
    Bucket: bucket,
    Key: key
  });
  
  const response = await s3Client.send(command);
  const metadata = response.Metadata; // Note: Capital M
  
  // Metadata keys are lowercase without x-amz-meta- prefix when read
  const assetId = metadata.assetid;
  const workspaceId = metadata.workspaceid;
  const folderIdString = metadata.folderid; // This is: '["folder-id"]'
  
  // Parse the folder ID array
  let folderIds: string[] = [];
  try {
    folderIds = JSON.parse(folderIdString || '[]');
  } catch (e) {
    console.error('Failed to parse folderid:', e);
    folderIds = [];
  }
  
  const folderId = folderIds[0] || null; // Get first folder ID or null
  
  console.log('Asset ID:', assetId);
  console.log('Workspace ID:', workspaceId);
  console.log('Folder ID:', folderId);
  
  // Now save to your database with the folder ID
  await saveToDatabase({
    assetId,
    workspaceId,
    folderId, // This will be the UUID or null
    // ... other fields
  });
};
```

## Key Points

1. **Metadata is NOT in the S3 Event**: You must call `GetObjectCommand` to retrieve metadata
2. **Keys are lowercase**: `folderid` not `folderId`
3. **No prefix when reading**: SDK strips the `x-amz-meta-` prefix automatically
4. **Folder ID is JSON string**: Parse it with `JSON.parse(metadata.folderid)` to get array
5. **Empty folder = empty array**: Root level files have `folderid: '[]'`

## Example Complete Handler

```typescript
import { S3Event } from 'aws-lambda';
import { S3Client, GetObjectCommand } from '@aws-sdk/client-s3';
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, PutCommand } from '@aws-sdk/lib-dynamodb';

const s3Client = new S3Client({ region: process.env.AWS_REGION });
const dynamoClient = DynamoDBDocumentClient.from(new DynamoDBClient({ region: process.env.AWS_REGION }));

export const handler = async (event: S3Event) => {
  console.log('S3 Event received:', JSON.stringify(event, null, 2));
  
  for (const record of event.Records) {
    const bucket = record.s3.bucket.name;
    const key = decodeURIComponent(record.s3.object.key.replace(/\+/g, ' '));
    
    console.log(`Processing file: ${key} from bucket: ${bucket}`);
    
    try {
      // Get object metadata
      const response = await s3Client.send(new GetObjectCommand({
        Bucket: bucket,
        Key: key
      }));
      
      const metadata = response.Metadata || {};
      console.log('Metadata received:', JSON.stringify(metadata, null, 2));
      
      // Parse folder IDs
      let folderIds: string[] = [];
      try {
        folderIds = JSON.parse(metadata.folderid || '[]');
      } catch (e) {
        console.error('Failed to parse folderid:', e);
      }
      
      // Prepare asset data
      const assetData = {
        assetId: metadata.assetid,
        workspaceId: metadata.workspaceid,
        fileName: metadata.filename,
        fileSize: parseInt(metadata.filesize || '0'),
        fileType: metadata.filetype,
        s3Key: key,
        s3Url: metadata.s3url,
        folderId: folderIds[0] || null, // First folder or null for root
        uploadedBy: metadata.uploadedby,
        uploadedAt: metadata.uploadedat,
        createdAt: new Date().toISOString()
      };
      
      console.log('Saving asset to DynamoDB:', JSON.stringify(assetData, null, 2));
      
      // Save to DynamoDB
      await dynamoClient.send(new PutCommand({
        TableName: process.env.ASSETS_TABLE_NAME,
        Item: assetData
      }));
      
      console.log(`Successfully processed asset: ${assetData.assetId}`);
      
    } catch (error) {
      console.error('Error processing S3 event:', error);
      throw error;
    }
  }
  
  return { statusCode: 200, body: 'Success' };
};
```

## Testing

After uploading a file, check your CloudWatch logs to see:
1. The metadata object structure
2. The parsed folder ID
3. Confirm it's being saved to your database with the correct folder ID
