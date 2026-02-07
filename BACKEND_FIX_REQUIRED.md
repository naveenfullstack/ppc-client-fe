# Backend Fix Required: Folder parentId Not Being Saved

## Problem
When creating a folder inside another folder, the `parentId` is not being saved in the database. The folder is created at the root level instead of nested under the parent folder.

## Frontend Status ✅
The frontend is correctly sending the `parentId` parameter:

```typescript
// Request payload being sent
{
  folderName: "test",
  workspaceId: "4f610978-7b6d-4633-5a8d-f4bf48838b6c",
  parentId: "ecc59ac4-7c9f-44c2-b763-4aece5203371" // ID of "fitwin" folder
}
```

## Backend Issue ❌
The API endpoint `/media/folders` (POST) is **not saving** the `parentId` field to the database.

**Expected behavior:** The created folder should have `parentFolderId` field set to the provided `parentId`.

**Actual behavior:** The created folder has `parentFolderId: null`, causing it to appear at root level.

## Backend Files to Check

### 1. `d:\projects\pepcut\ppc-media\routes\folders\createFolder.ts`

Check if the endpoint is:
1. ✅ Receiving the `parentId` parameter from request body
2. ❌ **Saving the `parentId` to the database**

**Expected fix:**
```typescript
// In createFolder.ts
const { folderName, workspaceId, parentId } = req.body;

// When inserting into database, include parentId
const newFolder = await db.insert({
  folderId: generateId(),
  folderName: folderName,
  workspaceId: workspaceId,
  parentId: parentId || null,  // ← MAKE SURE THIS IS INCLUDED
  createdAt: new Date(),
  updatedAt: new Date()
});
```

### 2. Database Schema

Verify the `folders` table has a `parentId` or `parentFolderId` column:

```sql
-- Expected schema
CREATE TABLE folders (
  folderId VARCHAR(255) PRIMARY KEY,
  folderName VARCHAR(255) NOT NULL,
  workspaceId VARCHAR(255) NOT NULL,
  parentId VARCHAR(255),  -- ← This column must exist
  createdAt TIMESTAMP,
  updatedAt TIMESTAMP,
  FOREIGN KEY (parentId) REFERENCES folders(folderId) ON DELETE CASCADE
);
```

## Testing Steps

After fixing the backend:

1. Navigate inside a folder (e.g., "fitwin")
2. Click "Create Folder"
3. Enter a folder name (e.g., "test")
4. Check the API response - it should include:
   ```json
   {
     "folderId": "...",
     "folderName": "test",
     "workspaceId": "...",
     "parentId": "ecc59ac4-7c9f-44c2-b763-4aece5203371",  // ← Should be set
     "createdAt": "...",
     "updatedAt": "..."
   }
   ```
5. The new folder should appear nested under "fitwin", not at root

## Frontend Debug Logs Added

I've added comprehensive logging in the frontend to help track the issue:
- Logs the payload before sending to API
- Logs the API response
- Logs what's being sent by the mutation hook

Check browser console when creating a folder to see these logs.

## Summary

**Frontend:** ✅ Working correctly - sending `parentId` in request  
**Backend:** ❌ Not saving `parentId` to database  
**Solution:** Update `createFolder.ts` to save the `parentId` field when inserting the new folder record.
