export class Device {
  constructor(private readonly id: string) {}
  name(): string {
    return this.id;
  }
}
