import { ACTIVE_ENV } from './api';

// Billing IDs for different environments
const ENV_BILLING_IDS = {
  prod: {
    WORKSPACE: {
      billingId: '0a0e11d0-2420-4383-aeda-c2a09c65004a',
      Starter: '39f071fe-48c9-4288-af8f-69e4c19037d7',
      business: '0de858b2-e179-4255-8561-8f488897618d',
      enterprice: "5e09c236-2b70-41d9-8490-cd9c592c800c"
    },
    MAINTANANCE : {
      billingId: '293f3942-d9b8-4c91-8c60-bfd6612ac124',
    },
    WEBSITE : {
      billingId: '339b9b3b-dc6f-46f0-84d3-bb4742c9e469',
    },
    ANALYTICS : {
      billingId: 'f661ff0f-ad43-4e1f-9e37-dddcd6d57180',
    },
  },
  qa: {
    WORKSPACE: {
      billingId: 'd53e3ab9-3320-44e2-887f-17d6395bd470',
      Starter: '1a556ed0-6a36-4c72-88d1-add12d29520c',
      business: '59bcb9f9-7a64-4642-94fa-9e350a1b2005',
      enterprice: "104ae1f7-6a63-4d1d-8a15-d3a24e04dad6"
    },
    MAINTANANCE: {
      billingId: '0e60402e-c8af-43bf-ac85-9cf8468ddbd3',
    },
    ANALYTICS: {
      billingId: '1802e3a6-ba9c-4d5d-96a1-f7baa4c7f4bb',
    },
    WEBSITE: {
      billingId: '05ae8b08-86ad-4d94-8cf2-1796cc300b65',
    }
  },
  local: {
    WORKSPACE: {
      billingId: 'd53e3ab9-3320-44e2-887f-17d6395bd470',
      Starter: '1a556ed0-6a36-4c72-88d1-add12d29520c',
      business: '59bcb9f9-7a64-4642-94fa-9e350a1b2005',
      enterprice: "104ae1f7-6a63-4d1d-8a15-d3a24e04dad6"
    },
    MAINTANANCE: {
      billingId: '0e60402e-c8af-43bf-ac85-9cf8468ddbd3',
    },
    ANALYTICS: {
      billingId: '1802e3a6-ba9c-4d5d-96a1-f7baa4c7f4bb',
    },
    WEBSITE: {
      billingId: '05ae8b08-86ad-4d94-8cf2-1796cc300b65',
    }
  }
};

// Get active environment billing IDs
export const BILLING_IDS = ENV_BILLING_IDS[ACTIVE_ENV];