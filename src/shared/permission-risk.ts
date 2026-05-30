import type { RiskLevel } from './types';



const PERMISSION_RISK: Record<string, { whyItMatters: string; riskLevel: RiskLevel }> = {

  geolocation: {

    whyItMatters: 'Can reveal precise user location.',

    riskLevel: 'high',

  },

  notifications: {

    whyItMatters: 'Can send persistent messages to the user.',

    riskLevel: 'medium',

  },

  'camera / microphone': {

    whyItMatters: 'Can access the device camera or microphone.',

    riskLevel: 'critical',

  },

  clipboard: {

    whyItMatters: 'Can read or write clipboard contents.',

    riskLevel: 'high',

  },

  'Web Bluetooth': {

    whyItMatters: 'Can discover and connect to nearby Bluetooth devices.',

    riskLevel: 'high',

  },

  'Web USB': {

    whyItMatters: 'Can interact with connected USB devices.',

    riskLevel: 'high',

  },

  'Web HID': {

    whyItMatters: 'Can access human interface devices.',

    riskLevel: 'medium',

  },

  'persistent storage': {

    whyItMatters: 'Can request durable storage that survives cleanup.',

    riskLevel: 'medium',

  },

};



export function getPermissionRiskMeta(name: string): {

  whyItMatters: string;

  riskLevel: RiskLevel;

} {

  return (

    PERMISSION_RISK[name] ?? {

      whyItMatters: 'This capability may access sensitive browser or device features.',

      riskLevel: 'medium',

    }

  );

}

