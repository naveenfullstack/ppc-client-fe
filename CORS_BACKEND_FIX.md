# CORS Backend Fix Required

## Issue
The Lambda function is not returning proper CORS headers, causing browser to block the requests.

## Backend Fix Needed
Add these headers to your Lambda function response:

```javascript
// For Node.js Lambda
exports.handler = async (event) => {
  // ... your logic here
  
  return {
    statusCode: 200,
    headers: {
      'Access-Control-Allow-Origin': '*', // or specify your frontend domain
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, apiKey, clientId',
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(responseData)
  };
};
```

## Serverless Framework Configuration
If using Serverless Framework, add to `serverless.yml`:

```yaml
functions:
  login:
    handler: auth/login.handler
    events:
      - http:
          path: auth/login
          method: post
          cors:
            origin: '*'
            headers:
              - Content-Type
              - apiKey
              - clientId
  
  signup:
    handler: auth/signup.handler
    events:
      - http:
          path: auth/signup
          method: post
          cors:
            origin: '*'
            headers:
              - Content-Type
              - apiKey
              - clientId
```

## API Gateway Configuration
If configuring directly in API Gateway:
1. Enable CORS in API Gateway console
2. Add custom headers: `apiKey`, `clientId`
3. Deploy the API after making changes

## Frontend Changes Made
- Created axios instance with proper configuration
- Added error interceptor for better error handling
- Configured Next.js headers (though this won't fix external API CORS)
- Set `withCredentials: false` to avoid preflight complications
