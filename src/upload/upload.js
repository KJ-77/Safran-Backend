// import multer from "multer";
// import path from "path";
// import fs from "fs";
// import { fileURLToPath } from "url";

// // Get current directory
// const __filename = fileURLToPath(import.meta.url);
// const __dirname = path.dirname(__filename);

// // Create uploads directory if it doesn't exist
// const uploadDir = path.join(__dirname, "../../uploads");
// console.log("Upload directory:", uploadDir);
// if (!fs.existsSync(uploadDir)) {
//   fs.mkdirSync(uploadDir, { recursive: true });
//   console.log("Created uploads directory");
// }

// // Set up storage for uploaded files
// const storage = multer.diskStorage({
//   destination: function (req, file, cb) {
//     cb(null, uploadDir);
//   },
//   filename: function (req, file, cb) {
//     const uniqueName = Date.now() + "-" + file.originalname;
//     console.log("Saving file as:", uniqueName);
//     cb(null, uniqueName);
//   },
// });

// // Check file type
// const fileFilter = (req, file, cb) => {
//   console.log(
//     "Processing file:",
//     file.originalname,
//     "Mimetype:",
//     file.mimetype
//   );

//   // Always allow other form fields even if they're not files
//   // This ensures videoTrailer JSON data is processed
//   if (file.fieldname !== "image" && file.fieldname !== "pdf") {
//     console.log(`Allowing non-file field: ${file.fieldname}`);
//     return cb(null, true);
//   }

//   const allowedMimeTypes = /jpeg|jpg|png|gif|pdf/;
//   const mimetype = allowedMimeTypes.test(file.mimetype);

//   // Allow PDF files with application/pdf mimetype
//   if (file.mimetype === "application/pdf") {
//     return cb(null, true);
//   }

//   // For images, check both mimetype and extension
//   const extname = /jpeg|jpg|png|gif/.test(
//     path.extname(file.originalname).toLowerCase().substring(1)
//   );

//   if (mimetype && extname) {
//     return cb(null, true);
//   }

//   cb(new Error("Only image files and PDF documents are allowed!"));
// };

// const upload = multer({
//   storage: storage,
//   limits: { fileSize: 10 * 1024 * 1024 }, // 10MB max file size
//   fileFilter: fileFilter,
// });

// export default upload;


import multer, { diskStorage } from 'multer';
import { nanoid } from 'nanoid';
import sharp from 'sharp';
import path from 'path';
import fs from 'fs';
import { promises as fsPromises } from 'fs';

// File filter for images
const imageFileFilter = (req, file, cb) => {
  const allowedMimeTypes = /jpeg|jpg|png|gif|webp/;
  const mimetype = allowedMimeTypes.test(file.mimetype);
  const extname = allowedMimeTypes.test(
    path.extname(file.originalname).toLowerCase().substring(1)
  );

  if (mimetype && extname) {
    return cb(null, true);
  }
  cb(new Error('Only image files (JPEG, PNG, GIF, WebP) are allowed!'));
};

export const upload = ({ folder }) => {
  const storage = diskStorage({
    destination: (req, file, cb) => {
      const destination = `uploads/${folder}/${file.fieldname}`;
      fs.mkdirSync(destination, { recursive: true });
      cb(null, destination);
    },
    filename: (req, file, cb) => {
      cb(null, nanoid() + '-' + file.originalname);
    },
  });

  const multerupload = multer({ 
    storage,
    limits: { 
      fileSize: 30 * 1024 * 1024 // 30MB max file size
    },
    fileFilter: imageFileFilter
  });
  return multerupload;
};

// Helper function to get full file path for database storage
export const getFullFilePath = (req, folder, fieldName = 'image') => {
  if (!req.file) return null;
  return `uploads/${folder}/${fieldName}/${req.file.filename}`;
};

// Helper function to get full file paths for multiple files
export const getFullFilePaths = (req, folder) => {
  if (!req.files) return {};
  
  const paths = {};
  Object.keys(req.files).forEach(fieldName => {
    if (req.files[fieldName] && req.files[fieldName].length > 0) {
      paths[fieldName] = `uploads/${folder}/${fieldName}/${req.files[fieldName][0].filename}`;
    }
  });
  return paths;
};

// Error handling middleware for multer
export const handleMulterError = (err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({
        status: 'error',
        message: 'File too large. Maximum file size is 15MB.',
      });
    }
    if (err.code === 'LIMIT_FILE_COUNT') {
      return res.status(400).json({
        status: 'error',
        message: 'Too many files uploaded.',
      });
    }
    if (err.code === 'LIMIT_UNEXPECTED_FILE') {
      return res.status(400).json({
        status: 'error',
        message: 'Unexpected file field.',
      });
    }
    return res.status(400).json({
      status: 'error',
      message: 'File upload error: ' + err.message,
    });
  }

  if (err.message && err.message.includes('Only image files')) {
    return res.status(400).json({
      status: 'error',
      message: 'Only image files (JPEG, PNG, GIF, WebP) are allowed.',
    });
  }

  next(err);
};

export const resizeImage = ({ width, height, fieldName }) => async (req, res, next) => {
  if (!req.files || Object.keys(req.files).length === 0) {
    return next(); 
  }

  try {
    const filesArray = req.files[fieldName]; 
    if (!filesArray) {
      return next();
    }

    await Promise.all(
      filesArray.map(async (file) => {
        const filePath = path.join(file.destination, file.filename); 
        const tempFilePath = `${filePath}-temp`;

        const image = sharp(filePath);
        const { format } = await image.metadata();

        
        await image
          .resize(width, height, {
            fit: sharp.fit.inside,
            kernel: sharp.kernel.lanczos3, 
          })
          .toFormat(
            format === 'jpeg' || format === 'jpg' ? 'jpeg' : 'png',
            {
              quality: format === 'jpeg' || format === 'jpg' ? 90 : undefined, 
            }
          )
          .toFile(tempFilePath); 

       
        await fsPromises.rename(tempFilePath, filePath);
      })
    );

    next();
  } catch (error) {
    return res.status(500).json({ message: 'Image resizing failed', error });
  }
};
