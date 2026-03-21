import { db, tables } from "../db";
import { rescuers } from "./rescuers.mock";
import { vehicles } from "./vehicles.mock";
import { locations } from "./locations.mock";

const seedRescuers = async () => {
  await db.delete(tables.rescuer);
  await db.insert(tables.rescuer).values(rescuers);
  console.log("Seeded rescuers");
};

const seedVehicles = async () => {
  await db.delete(tables.vehicle);
  await db.insert(tables.vehicle).values(vehicles);
  console.log("Seeded vehicles");
};

const seedLocations = async () => {
  await db.delete(tables.location);

  for (const location of locations) {
    const { victims, ...locationData } = location;
    const [createdLocation] = await db
      .insert(tables.location)
      .values(locationData)
      .returning();
    await db.insert(tables.victim).values(
      victims.map(victim => ({
        ...victim,
        locationId: createdLocation.id,
      })),
    );
  }
  console.log("Seeded locations");
};

export const seed = async () => {
  await seedRescuers();
  await seedVehicles();
  await seedLocations();
};

seed();
