import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { IntegrationsService } from './integrations.service';
import { IntegrationsController } from './integrations.controller';
import { EbayController } from './ebay.controller';
import { EbayService } from './providers/ebay/ebay.service';
import { ProviderRegistryService } from './providers/framework/provider-registry.service';

@Module({
  imports: [ConfigModule],
  controllers: [IntegrationsController, EbayController],
  providers: [
    IntegrationsService,
    EbayService,
    ProviderRegistryService,
  ],
  exports: [IntegrationsService, EbayService, ProviderRegistryService],
})
export class IntegrationsModule {}