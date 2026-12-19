import { Injectable } from '@nestjs/common';

@Injectable()
export class AppService {
  getHealth() {
    return { status: 'ok', service: 'lifeos2027-api', time: new Date().toISOString() };
  }
}
