const sharp = require('sharp');
const path = require('path');
const fs = require('fs').promises;
const crypto = require('crypto');
const config = require('../config/config');

class ImageTransform {
  /**
   * Check if file is an image
   */
  static isImage(mimeType) {
    return mimeType && mimeType.startsWith('image/');
  }

  /**
   * Generate transformed filename
   */
  static generateTransformedFilename(originalFilename, transformParams) {
    const ext = path.extname(originalFilename);
    const hash = crypto.createHash('md5')
      .update(JSON.stringify(transformParams))
      .digest('hex')
      .substring(0, 8);
    const timestamp = Date.now();
    return `${timestamp}-transformed-${hash}${ext}`;
  }

  /**
   * Get transformation directory
   */
  static getTransformDir() {
    return path.join(config.storage.uploadDir, 'transformed');
  }

  /**
   * Ensure transformation directory exists
   */
  static async ensureTransformDir() {
    try {
      await fs.access(this.getTransformDir());
    } catch {
      await fs.mkdir(this.getTransformDir(), { recursive: true });
    }
  }

  /**
   * Transform image with various options
   *
   * @param {string} inputPath - Path to original image
   * @param {object} options - Transformation options
   * @param {number} options.width - Target width
   * @param {number} options.height - Target height
   * @param {string} options.fit - Fit mode (cover, contain, fill, inside, outside)
   * @param {string} options.format - Output format (jpeg, png, webp, avif)
   * @param {number} options.quality - Quality (1-100)
   * @param {boolean} options.grayscale - Convert to grayscale
   * @param {number} options.blur - Blur amount (0.3-1000)
   * @param {number} options.rotate - Rotation angle
   * @param {boolean} options.flip - Flip vertically
   * @param {boolean} options.flop - Flip horizontally
   * @returns {Promise<object>} Transformation result
   */
  static async transform(inputPath, options = {}) {
    await this.ensureTransformDir();

    const {
      width,
      height,
      fit = 'cover',
      format,
      quality = 80,
      grayscale = false,
      blur,
      rotate,
      flip = false,
      flop = false
    } = options;

    let transformer = sharp(inputPath);

    // Get metadata
    const metadata = await transformer.metadata();

    // Resize
    if (width || height) {
      transformer = transformer.resize({
        width: width ? parseInt(width) : undefined,
        height: height ? parseInt(height) : undefined,
        fit: fit,
        withoutEnlargement: false
      });
    }

    // Rotate
    if (rotate) {
      transformer = transformer.rotate(parseInt(rotate));
    }

    // Flip/Flop
    if (flip) {
      transformer = transformer.flip();
    }
    if (flop) {
      transformer = transformer.flop();
    }

    // Grayscale
    if (grayscale) {
      transformer = transformer.grayscale();
    }

    // Blur
    if (blur) {
      const blurAmount = Math.min(Math.max(parseFloat(blur), 0.3), 1000);
      transformer = transformer.blur(blurAmount);
    }

    // Format and quality
    const outputFormat = format || metadata.format || 'jpeg';
    switch (outputFormat) {
      case 'jpeg':
      case 'jpg':
        transformer = transformer.jpeg({ quality: parseInt(quality) });
        break;
      case 'png':
        transformer = transformer.png({ quality: parseInt(quality) });
        break;
      case 'webp':
        transformer = transformer.webp({ quality: parseInt(quality) });
        break;
      case 'avif':
        transformer = transformer.avif({ quality: parseInt(quality) });
        break;
      default:
        transformer = transformer.jpeg({ quality: parseInt(quality) });
    }

    // Generate output path
    const outputFilename = this.generateTransformedFilename(
      path.basename(inputPath),
      options
    );
    const outputPath = path.join(this.getTransformDir(), outputFilename);

    // Execute transformation
    await transformer.toFile(outputPath);

    // Get file stats
    const stats = await fs.stat(outputPath);

    return {
      path: outputPath,
      filename: outputFilename,
      size: stats.size,
      format: outputFormat,
      originalFormat: metadata.format,
      transformations: options
    };
  }

  /**
   * Generate thumbnail
   */
  static async generateThumbnail(inputPath, size = 200) {
    return await this.transform(inputPath, {
      width: size,
      height: size,
      fit: 'cover',
      quality: 80
    });
  }

  /**
   * Optimize image (reduce file size without much quality loss)
   */
  static async optimize(inputPath, targetFormat = 'jpeg') {
    const metadata = await sharp(inputPath).metadata();

    const options = {
      format: targetFormat,
      quality: 85
    };

    // Additional optimization based on format
    if (metadata.width && metadata.width > 2000) {
      options.width = 2000; // Max width for optimization
    }

    return await this.transform(inputPath, options);
  }

  /**
   * Delete transformed file
   */
  static async deleteTransformed(filename) {
    try {
      const filePath = path.join(this.getTransformDir(), filename);
      await fs.unlink(filePath);
      return true;
    } catch (error) {
      console.error('Error deleting transformed file:', error);
      return false;
    }
  }
}

module.exports = ImageTransform;
