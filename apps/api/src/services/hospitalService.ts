import { prisma } from '../config/prisma';

export class HospitalService {
  public static async getAllHospitals() {
    return prisma.hospital.findMany({
      orderBy: { name: 'asc' }
    });
  }

  public static async searchHospitals(query: string) {
    if (!query || !query.trim()) {
      return this.getAllHospitals();
    }

    const trimmed = query.trim().toLowerCase();
    const all = await prisma.hospital.findMany();

    return all.filter(
      (h) =>
        h.name.toLowerCase().includes(trimmed) ||
        h.address.toLowerCase().includes(trimmed)
    );
  }
}
