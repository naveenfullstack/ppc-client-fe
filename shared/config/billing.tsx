import { TbBusinessplan } from 'react-icons/tb';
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
  },
  local: {
    WORKSPACE: {
      billingId: '0a0e11d0-2420-4383-aeda-c2a09c65004a',
      Starter: '39f071fe-48c9-4288-af8f-69e4c19037d7',
      business: '0de858b2-e179-4255-8561-8f488897618d',
      enterprice: "5e09c236-2b70-41d9-8490-cd9c592c800c"
    },
  },
  qa: {
    WORKSPACE: {
      billingId: 'd53e3ab9-3320-44e2-887f-17d6395bd470',
      Starter: '1a556ed0-6a36-4c72-88d1-add12d29520c',
      business: '59bcb9f9-7a64-4642-94fa-9e350a1b2005',
      enterprice: "104ae1f7-6a63-4d1d-8a15-d3a24e04dad6"
    },
  },
};

// Get active environment billing IDs
export const BILLING_IDS = ENV_BILLING_IDS[ACTIVE_ENV];