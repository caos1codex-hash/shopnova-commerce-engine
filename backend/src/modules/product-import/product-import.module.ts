import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ProductImportController } from './product-import.controller';
import { ProductImportService } from './product-import.service';
import { ProductMapperStep } from './steps/product-mapper.step';
import { ProductValidatorStep } from './steps/product-validator.step';
import { NormalizerStep } from './steps/normalizer.step';
import { CategoryMapperStep } from './steps/category-mapper.step';
import { CurrencyMapperStep } from './steps/currency-mapper.step';
import { PricingEngineStep } from './steps/pricing-engine.step';
import { ImageProcessorStep } from './steps/image-processor.step';
import { DuplicateDetectorStep } from './steps/duplicate-detector.step';
import { StockProcessorStep } from './steps/stock-processor.step';
import { SeoGeneratorStep } from './steps/seo-generator.step';
import { DatabaseWriterStep } from './steps/database-writer.step';

@Module({
  imports: [ConfigModule],
  controllers: [ProductImportController],
  providers: [
    ProductImportService,
    ProductMapperStep,
    ProductValidatorStep,
    NormalizerStep,
    CategoryMapperStep,
    CurrencyMapperStep,
    PricingEngineStep,
    ImageProcessorStep,
    DuplicateDetectorStep,
    StockProcessorStep,
    SeoGeneratorStep,
    DatabaseWriterStep,
  ],
  exports: [ProductImportService],
})
export class ProductImportModule {}