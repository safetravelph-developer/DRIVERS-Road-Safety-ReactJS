import { ApolloServer } from '@apollo/server';
import { startStandaloneServer } from '@apollo/server/standalone';
import mongoose from 'mongoose';
import crypto from 'crypto';

// 1. Connect to MongoDB
const MONGO_URI = 'mongodb://127.0.0.1:27017/drivers';
mongoose.connect(MONGO_URI)
  .then(() => console.log('✅ Connected to MongoDB:', MONGO_URI))
  .catch((err) => console.error('❌ MongoDB connection error:', err));

// 2. Map Mongoose Models to Your Exact Collections
const RecordModel = mongoose.model('Record', new mongoose.Schema({}, { strict: false }), 'record');
const VehicleModel = mongoose.model('Vehicle', new mongoose.Schema({}, { strict: false }), 'vehicle');
const PersonModel = mongoose.model('Person', new mongoose.Schema({}, { strict: false }), 'person');
const NoteModel = mongoose.model('Note', new mongoose.Schema({}, { strict: false }), 'notes');
const PhotoModel = mongoose.model('Photo', new mongoose.Schema({}, { strict: false }), 'photos');

const toEnumFormat = (val) => {
  if (!val || typeof val !== 'string') return null;
  return val.trim().toUpperCase().replace(/[\s-]+/g, '_');
};

// 3. GraphQL Schema
const typeDefs = `#graphql
  scalar DateTime

  enum SeverityEnum {
    PROPERTY_DAMAGE
    INJURY
    FATAL
  }

enum WeatherEnum {
  DAY
  CLEAR_DAY
  CLEAR_NIGHT
  CLOUDY
  FOG
  HAIL
  PARTIALLY_CLOUDY_DAY
  PARTIALLY_CLOUDY_NIGHT
  RAIN
  THUNDERSTORM
  WIND
  OVERCAST_CLOUDS
  SCATTERED_CLOUDS
  FEW_CLOUDS
  BROKEN_CLOUDS
  MODERATE_RAIN
  LIGHT_RAIN
  TORNADO
}

  enum LightEnum {
    DAWN
    DAY
    DUSK
    NIGHT
  }

  enum MainCauseEnum {
    HUMAN_ERROR
    VEHICLE_DEFECT
    ROAD_DEFECT
    OTHER
  }

enum CollisionTypeEnum {
  HEAD_ON
  REAR_END
  RIGHT_ANGLE
  OTHER_ANGLE
  SIDE_SWIPE
  OVERTURNED_VEHICLE
  HIT_OBJECT_ON_ROAD
  HIT_OBJECT_OFF_ROAD
  HIT_PARKED_VEHICLE
  HIT_PEDESTRIAN
  HIT_ANIMAL
  OTHER
}

  enum AgencyEnum {
    PNP
    LOCAL_TRAFFIC_UNIT
    BGCEA
    CCTO
    MMDA_METROBASE
    OTHER
  }

  enum CrashTypeEnum {
    PEDESTRIAN_ON_FOOT
    VEHICLE_FROM_ADJACENT_DIRECTION_INTERSECTION_ONLY
    VEHICLE_FROM_ADJACENT_DIRECTION
    VEHICLE_FROM_SAME_DIRECTION
    MANEUVERING
    OVERTAKING
    ON_PATH
    OFF_PATH_STRAIGHT
    OFF_PATH_CURVE
    PASSENGER_AND_MISCELLANEOUS
  }

  type Location {
    id: ID
    latitude: Float
    longitude: Float
    address: String
  }

  type IncidentDetails {
    id: ID
    location: Location
    fromDateTime: DateTime
    toDateTime: DateTime
    weather: String
    light: String
    severities: [String]
    mainCause: String
    collisionType: String
    reportingAgency: String
    encoderEmail: String
    description: String
    locationApproximate: Boolean
  }

  type Person {
    id: ID
    involvement: String
    firstName: String
    middleName: String
    lastName: String
    address: String
    gender: String
    licenseNumber: String
    age: Int
    driverError: String
    injury: String
    alchoholSuspicion: Boolean
    drugsSuspicion: Boolean
    seatbeltState: String
    helmetState: String
    hospital: String
    gradeLevel: String
  }

  type Vehicle {
    id: ID
    classification: String
    vehicleType: String
    make: String
    plateNumber: String
    model: String
    maneuver: String
    damages: String
    defects: String
    loading: String
    insuranceDetails: String
    engineNumber: String
    chassisNumber: String
  }

  type Photo {
    id: ID
    url: String
    description: String
  }

  type Party {
    id: ID
    name: String
    partyIndex: Float
    adults: [Person]
    minors: [Person]
    vehicle: Vehicle
    photos: [Photo]
  }

  type CrashDiagram {
    id: ID
    crashType: String
    movementCode: String
  }

  type Incident {
    id: ID!
    incidentDetails: IncidentDetails
    parties: [Party]
    notes: String
    crashDiagram: CrashDiagram
    isVerified: Boolean
  }

  type PaginationDetails {
    page: Int
    resultsPerPage: Int
    totalCount: Int
    hasPreviousPage: Boolean
    hasNextPage: Boolean
    previousPage: Int
    nextPage: Int
    numberOfPages: Int
  }

  type PaginatedIncidents {
    entities: [Incident]
    paginationDetails: PaginationDetails
  }

  input IncidentFilterInput {
    fromDate: DateTime
    toDate: DateTime
    incidentDetailsSeverities: [SeverityEnum]
    isVerified: Boolean
    hasMinors: Boolean
    city: String
  }

  input PaginationOptionInput {
    page: Float
    resultsPerPage: Int
  }

  input SortOptionsInput {
    by: String
    direction: String
  }

  input QueryOptionsInput {
    paginationOption: PaginationOptionInput
    sortOptions: SortOptionsInput
  }

  input LocationInput {
    latitude: Float
    longitude: Float
    address: String
  }

  input IncidentDetailsInput {
    collisionType: CollisionTypeEnum
    fromDateTime: DateTime
    toDateTime: DateTime
    description: String
    encoderEmail: String
    light: LightEnum
    location: LocationInput
    locationApproximate: Boolean
    mainCause: MainCauseEnum
    reportingAgency: AgencyEnum
    severities: SeverityEnum
    weather: WeatherEnum
  }

  input CrashDiagramInput {
    crashType: CrashTypeEnum
    movementCode: String
  }

  input PersonInput {
    involvement: String
    firstName: String
    middleName: String
    lastName: String
    address: String
    gender: String
    licenseNumber: String
    age: Int
    driverError: String
    injury: String
    alchoholSuspicion: Boolean
    drugsSuspicion: Boolean
    seatbeltState: String
    helmetState: String
    hospital: String
    gradeLevel: String
  }

  input VehicleInput {
    classification: String
    vehicleType: String
    make: String
    plateNumber: String
    model: String
    maneuver: String
    damages: String
    defects: String
    loading: String
    insuranceDetails: String
    engineNumber: String
    chassisNumber: String
  }

  input PhotoInput {
    url: String
    description: String
  }

  input PartyInput {
    name: String
    partyIndex: Float
    adults: [PersonInput]
    minors: [PersonInput]
    vehicle: VehicleInput
    photos: [PhotoInput]
  }

  input IncidentEntityInput {
    isVerified: Boolean
    incidentDetails: IncidentDetailsInput
    crashDiagram: CrashDiagramInput
    notes: String
    parties: [PartyInput]
  }

  type Query {
    incident_findAllByFilterWithPagination(
      filters: IncidentFilterInput
      options: QueryOptionsInput
    ): PaginatedIncidents

    incident_findOneById(id: ID!, options: QueryOptionsInput): Incident
  }

  type Mutation {
    incident_add(entity: IncidentEntityInput!): Incident
    incident_validate(id: ID!): Incident
  }
`;

// 4. Resolvers
const resolvers = {
  Incident: {
    id: (rec) => rec.record_id || rec._id.toString(),
    isVerified: (rec) => (typeof rec.isVerified === 'boolean' ? rec.isVerified : true),
    incidentDetails: (rec) => rec,
crashDiagram: (rec) => ({
  id: rec._id.toString(),
  crashType: toEnumFormat(rec['Crash Type'] || rec.crashType),
  movementCode: rec['Movement Code'] || rec.movementCode || '',
}),
    notes: async (rec) => {
      if (rec.notes) return rec.notes;
      const noteDoc = await NoteModel.findOne({ record_id: rec.record_id }).lean();
      return noteDoc?.notes || noteDoc?.Note || noteDoc?.description || '';
    },
    parties: async (rec) => {
      const [vehicles, people, photos] = await Promise.all([
        VehicleModel.find({ record_id: rec.record_id }).lean(),
        PersonModel.find({ record_id: rec.record_id }).lean(),
        PhotoModel.find({ record_id: rec.record_id }).lean(),
      ]);

      const adults = people.filter((p) => (p.Age ?? p.age ?? 18) >= 18);
      const minors = people.filter((p) => (p.Age ?? p.age ?? 18) < 18);

      if (vehicles.length === 0) {
        return [{
          id: `${rec.record_id}-party-1`,
          name: 'Party 1',
          partyIndex: 1,
          adults,
          minors,
          vehicle: null,
          photos,
        }];
      }

      return vehicles.map((veh, idx) => ({
        id: veh.driverVehicle_id || veh._id.toString(),
        name: `Party ${idx + 1}`,
        partyIndex: idx + 1,
        adults: idx === 0 ? adults : [],
        minors: idx === 0 ? minors : [],
        vehicle: veh,
        photos: idx === 0 ? photos : [],
      }));
    },
  },

  IncidentDetails: {
    id: (rec) => rec._id.toString(),
    fromDateTime: (rec) => (rec.occurred_from ? new Date(rec.occurred_from).toISOString() : null),
    toDateTime: (rec) => (rec.occurred_to ? new Date(rec.occurred_to).toISOString() : null),
    weather: (rec) => {
      const w = toEnumFormat(rec.weather);
      return w === 'PARTLY_CLOUDY_DAY' ? 'PARTIALLY_CLOUDY_DAY' : w;
    },
    light: (rec) => toEnumFormat(rec.light),
    severities: (rec) => {
      const raw = rec['Severity'] || rec.severities;
      if (Array.isArray(raw)) return raw.map(toEnumFormat).filter(Boolean);
      const formatted = toEnumFormat(raw);
      return formatted ? [formatted] : [];
    },
    mainCause: (rec) => toEnumFormat(rec['Main Cause'] || rec.mainCause),
    collisionType: (rec) => toEnumFormat(rec['Collision Type'] || rec.collisionType),
    reportingAgency: (rec) => toEnumFormat(rec['Reporting Agency'] || rec.reportingAgency),
    encoderEmail: (rec) => rec.encoderEmail || '',
    description: (rec) => rec.description || rec.location_text || '',
    locationApproximate: (rec) => Boolean(rec['Location Approximate'] ?? rec.locationApproximate),
    location: (rec) => ({
      id: rec._id.toString(),
      latitude: rec.lat,
      longitude: rec.lon,
      address: rec.location_text || [rec.road, rec.neighborhood, rec.city].filter(Boolean).join(', '),
    }),
  },

  Vehicle: {
    id: (v) => v.driverVehicle_id || v._id?.toString(),
    classification: (v) => v['Classification'] ?? v.classification,
    vehicleType: (v) => v['Vehicle type'] ?? v.vehicleType,
    make: (v) => v['Make'] ?? v.make,
    plateNumber: (v) => v['Plate number'] ?? v.plateNumber,
    model: (v) => v['Model'] ?? v.model,
    maneuver: (v) => v['Maneuver'] ?? v.maneuver,
    damages: (v) => v['Damage'] ?? v.damages,
    defects: (v) => v['Defect'] ?? v.defects,
    loading: (v) => v['Loading'] ?? v.loading,
    insuranceDetails: (v) => v['Insurance details'] ?? v.insuranceDetails,
    engineNumber: (v) => v['Engine number'] ?? v.engineNumber,
    chassisNumber: (v) => v['Chassis number'] ?? v.chassisNumber,
  },

  Person: {
    id: (p) => p._id?.toString() || crypto.randomUUID(),
    age: (parent) => {
    const val = parent.age ?? parent.Age;
    return val !== null && val !== undefined && val !== '' ? Number(val) : null;
    },
    gender: (p) => p['Gender'] ?? p.gender,
    injury: (parent) => {
    const raw = parent.injury ?? parent.Injury;
    if (!raw) return null;
    // Normalize "Not Injured" -> "NOT_INJURED", "Fatal" -> "FATAL", etc.
    return String(raw).trim().toUpperCase().replace(/\s+/g, '_');
    },
    hospital: (p) => p['Hospital'] ?? p.hospital,
    involvement: (p) => p['Involvement'] ?? p.involvement,
    driverError: (p) => p['Driver error'] ?? p.driverError,
    firstName: (p) => p.firstName || p['First name'] || 'Anonymous',
    middleName: (p) => p.middleName || p['Middle name'] || '',
    lastName: (p) => p.lastName || p['Last name'] || '',
    address: (p) => p.address || p['Address'] || '',
    licenseNumber: (p) => p.licenseNumber || p['License number'] || '',
    gradeLevel: (p) => p.gradeLevel || p['Grade level'] || null,
    alchoholSuspicion: (p) => Boolean(p.alchoholSuspicion ?? (p['Alcohol/drugs']?.includes('Alcohol'))),
    drugsSuspicion: (p) => Boolean(p.drugsSuspicion ?? (p['Alcohol/drugs']?.includes('Drugs'))),
    seatbeltState: (p) => p.seatbeltState || p['Seat belt/helmet'] || null,
    helmetState: (p) => p.helmetState || p['Seat belt/helmet'] || null,
  },

  Query: {
    incident_findAllByFilterWithPagination: async (_, { filters = {}, options = {} }) => {
      console.log('📩 Incoming Query Filters:', JSON.stringify(filters));
      const query = {};

      if (typeof filters.isVerified === 'boolean') {
        query.isVerified = filters.isVerified ? { $ne: false } : false;
      }

      if (filters.incidentDetailsSeverities?.length) {
        const regexList = filters.incidentDetailsSeverities.map(
          (s) => new RegExp(`^${s.replace(/_/g, '[\\s_-]')}$`, 'i')
        );
        query.$or = [{ Severity: { $in: regexList } }, { severities: { $in: regexList } }];
      }

      const validStart = filters.fromDate && !isNaN(Date.parse(filters.fromDate)) ? new Date(filters.fromDate) : null;
      const validEnd = filters.toDate && !isNaN(Date.parse(filters.toDate)) ? new Date(filters.toDate) : null;
      if (validStart || validEnd) {
        query.occurred_from = {};
        if (validStart) query.occurred_from.$gte = validStart;
        if (validEnd) query.occurred_from.$lte = validEnd;
      }

      if (filters.hasMinors) {
        const minorRecordIds = await PersonModel.distinct('record_id', {
          $or: [{ Age: { $lt: 18 } }, { age: { $lt: 18 } }],
        });
        query.record_id = { $in: minorRecordIds };
      }

if (filters.city && filters.city !== 'All') {
  const cleanCity = filters.city.trim().replace(/^City of\s+/i, '');
  const escaped = cleanCity.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const exactCityRegex = new RegExp(`^(City of\\s+)?${escaped}(\\s+City)?$`, 'i');

  // Matches ", <City>, Metro Manila" or ", <City>, <Province/Region>, <4-digit ZIP>, Philippines"
  // Requires at least one preceding comma so street/barangay names at the start are ignored
  const municipalitySegmentRegex = new RegExp(
    `,\\s*(City of\\s+)?${escaped}(\\s+City)?,\\s*(Metro Manila|[^,]+,\\s*\\d{4},\\s*Philippines)`,
    'i'
  );

  query.$and = query.$and || [];
  query.$and.push({
    $or: [
      { city: exactCityRegex },
      { county: exactCityRegex },
      {
        $and: [
          { $or: [{ city: { $exists: false } }, { city: null }, { city: '' }] },
          { location_text: municipalitySegmentRegex },
        ],
      },
    ],
  });
}

      const page = Math.max(1, Math.floor(options?.paginationOption?.page || 1));
      const limit = options?.paginationOption?.resultsPerPage || 30;
      const skip = (page - 1) * limit;
      const sortDir = options?.sortOptions?.direction === 'ASC' ? 1 : -1;

      const [entities, totalCount] = await Promise.all([
        RecordModel.find(query).sort({ occurred_from: sortDir }).skip(skip).limit(limit).lean(),
        RecordModel.countDocuments(query),
      ]);

      console.log(`✅ Found ${entities.length} records (Total matching: ${totalCount})`);

      const numberOfPages = Math.max(1, Math.ceil(totalCount / limit));

      return {
        entities,
        paginationDetails: {
          page,
          resultsPerPage: limit,
          totalCount,
          hasPreviousPage: page > 1,
          hasNextPage: page < numberOfPages,
          previousPage: page > 1 ? page - 1 : null,
          nextPage: page < numberOfPages ? page + 1 : null,
          numberOfPages,
        },
      };
    },

    incident_findOneById: async (_, { id }) => {
      return (await RecordModel.findOne({ record_id: id }).lean()) || (await RecordModel.findById(id).lean());
    },
  },

  Mutation: {
incident_add: async (_, { entity }) => {
      const record_id = crypto.randomUUID();
      const details = entity?.incidentDetails || {};

      const newRecord = await RecordModel.create({
        record_id,
        created: new Date(),
        occurred_from: details.fromDateTime || new Date(),
        occurred_to: details.toDateTime || new Date(),
        lat: details.location?.latitude ?? null,
        lon: details.location?.longitude ?? null,
        location_text: details.location?.address || '',
        weather: details.weather || null,
        light: details.light || null,
        Severity: details.severities || 'INJURY',
        'Main Cause': details.mainCause || null,
        'Collision Type': details.collisionType || null,
        'Reporting Agency': details.reportingAgency || null,
        encoderEmail: details.encoderEmail || '',
        description: details.description || '',
        'Location Approximate': Boolean(details.locationApproximate),
        'Crash Type': entity?.crashDiagram?.crashType || null,
        'Movement Code': entity?.crashDiagram?.movementCode || '',
        notes: entity?.notes || '',
        isVerified: entity?.isVerified ?? false,
      });

      if (entity.notes) {
        await NoteModel.create({ record_id, notes: entity.notes });
      }

      for (const party of entity.parties || []) {
        if (party.vehicle) {
          await VehicleModel.create({
            record_id,
            driverVehicle_id: crypto.randomUUID(),
            Classification: party.vehicle.classification,
            'Vehicle type': party.vehicle.vehicleType,
            Make: party.vehicle.make,
            'Plate number': party.vehicle.plateNumber,
            Model: party.vehicle.model,
            Maneuver: party.vehicle.maneuver,
            Damage: party.vehicle.damages,
            Defect: party.vehicle.defects,
            Loading: party.vehicle.loading,
            'Insurance details': party.vehicle.insuranceDetails,
            'Engine number': party.vehicle.engineNumber,
            'Chassis number': party.vehicle.chassisNumber,
          });
        }

        const allPeople = [...(party.adults || []), ...(party.minors || [])];
        for (const person of allPeople) {
          await PersonModel.create({
            record_id,
            Age: person.age,
            Gender: person.gender,
            Injury: person.injury,
            Hospital: person.hospital,
            Involvement: person.involvement,
            'Driver error': person.driverError,
            firstName: person.firstName,
            middleName: person.middleName,
            lastName: person.lastName,
            'Seat belt/helmet': person.seatbeltState || person.helmetState,
          });
        }
      }

      return newRecord.toObject();
    },

    incident_validate: async (_, { id }) => {
      const updated = await RecordModel.findOneAndUpdate(
        { record_id: id },
        { isVerified: true },
        { new: true }
      ).lean();
      return updated || (await RecordModel.findByIdAndUpdate(id, { isVerified: true }, { new: true }).lean());
    },
  },
};

// 5. Start Server
async function startServer() {
  const server = new ApolloServer({ typeDefs, resolvers });
  const { url } = await startStandaloneServer(server, {
    listen: { port: 4000 },
  });
  console.log(`🚀 GraphQL Backend ready at: ${url}`);
}

startServer();