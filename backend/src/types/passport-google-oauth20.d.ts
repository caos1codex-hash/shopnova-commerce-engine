declare module 'passport-google-oauth20' {
  export interface Profile {
    id: string;
    displayName: string;
    name?: { familyName: string; givenName: string };
    emails?: Array<{ value: string; verified?: boolean }>;
    photos?: Array<{ value: string }>;
    provider: string;
    _json?: any;
  }
  export class Strategy {
    constructor(options: {
      clientID: string;
      clientSecret: string;
      callbackURL: string;
      scope?: string[];
    }, verify: (...args: any[]) => any);
    name: string;
    authenticate(req: any, options?: any): void;
  }
}