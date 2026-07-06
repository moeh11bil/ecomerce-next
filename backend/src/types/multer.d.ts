declare module "multer" {
  import { Request, NextFunction } from "express";
  interface MulterFile {
    fieldname: string;
    originalname: string;
    encoding: string;
    mimetype: string;
    size: number;
    destination: string;
    filename: string;
    path: string;
    buffer: Buffer;
  }
  type FileFilterCallback = (error: Error | null, accept?: boolean) => void;
  interface MulterOptions {
    storage?: any;
    limits?: { fileSize?: number };
    fileFilter?: (req: Request, file: MulterFile, cb: FileFilterCallback) => void;
  }
  interface MulterInstance {
    single(fieldname: string): (req: Request, res: any, next: NextFunction) => void;
  }
  function multer(options?: MulterOptions): MulterInstance;
  namespace multer {
    function memoryStorage(): any;
  }
  export default multer;
  export { multer, MulterFile, MulterOptions, MulterInstance };
}

declare namespace Express {
  interface Request {
    file?: import("multer").MulterFile;
  }
}
