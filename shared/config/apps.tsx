import { ACTIVE_ENV } from './api';

// App IDs for different environments
const ENV_APP_IDS = {
    prod: {
        CMS: 'ece67550-f25b-4b49-8b03-109bd6387b07',
    },
    local: {
        CMS: 'ece67550-f25b-4b49-8b03-109bd6387b07',
    },
    qa: {
        CMS: 'd9b611b0-28b1-47f9-8ad2-437d829f6f9f',
    },
};

// Get active environment app IDs
export const APP_IDS = ENV_APP_IDS[ACTIVE_ENV];