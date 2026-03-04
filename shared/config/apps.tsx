import { ACTIVE_ENV } from './api';

// App IDs for different environments
const ENV_APP_IDS = {
    prod: {
        CMS: 'ece67550-f25b-4b49-8b03-109bd6387b07',
        WORLD_CLOCK: '3d892cf7-f6a9-4684-a082-8ccc5414b6e8',
        PASSWORD_MANAGER: '34189e7d-5a89-4fac-aef1-f3b89df2ad3e',
        DOMAIN: 'f9a58b19-3ad6-4b07-ba87-2637ba43f6b2',
        MEDIA_MANAGER: 'a4029c73-2990-4dc9-8e74-e80cffebac90'
    },
    local: {
        CMS: 'ece67550-f25b-4b49-8b03-109bd6387b07',
    },
    qa: {
        CMS: 'd9b611b0-28b1-47f9-8ad2-437d829f6f9f',
        DOMAIN: 'df32511c-65e3-4833-8a50-b20796ddb4d2',
        PASSWORD_MANAGER: 'e92d0cda-fb17-43fc-8977-6c6eeaaa33df',
        MEDIA_MANAGER: '81685908-17d0-4a31-9d28-0831d376ea8b',
        WORLD_CLOCK: 'bb0ce691-442a-4de1-beec-e86ef7555c8b',
    },
};

// Get active environment app IDs
export const APP_IDS = ENV_APP_IDS[ACTIVE_ENV];