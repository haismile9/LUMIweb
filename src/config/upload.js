import multer from "multer";

// Use memory storage for S3 upload
export const upload = multer({
  storage: multer.memoryStorage(),
  limits: { 
    fileSize: 10 * 1024 * 1024, // 10MB
    files: 10, // Max 10 files
  },
  fileFilter: (req, file, cb) => {
    // Only accept images
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are allowed'), false);
    }
  },
});

// Middleware for multiple image upload
export const uploadProductImages = upload.array('images', 10);

// Error handler
export const handleUploadError = (error, req, res, next) => {
  if (error instanceof multer.MulterError) {
    if (error.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({
        message: 'File quá lớn. Kích thước tối đa là 10MB.',
      });
    }
    if (error.code === 'LIMIT_FILE_COUNT') {
      return res.status(400).json({
        message: 'Quá nhiều file. Tối đa 10 ảnh.',
      });
    }
  }

  if (error.message === 'Only image files are allowed') {
    return res.status(400).json({
      message: 'Chỉ chấp nhận file ảnh!',
    });
  }

  next(error);
};
