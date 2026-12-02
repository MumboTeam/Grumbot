import { MemberInstance } from "../models/member.js";

declare global {
  namespace Express {
    interface Request {
      member?: MemberInstance;
    }
  }
}
