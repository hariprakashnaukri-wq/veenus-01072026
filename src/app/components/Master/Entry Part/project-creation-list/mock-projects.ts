import { ProjectItem } from "../project-creation/project-creation.interfaces";

export const MOCK_PROJECTS: ProjectItem[] = [
  {
    id: 1,
    projectName: 'Sample Project',
    prefix: 'SP',
    companyID: 1,
    typeofWorkID: 1,
    contactPerson: 'John Doe',
    contactNo: '9876543210',
    projectAddress: 'Sample Address',
    cityID: 1,
    projectStatus: 'R', // R = Running
    startingDate: '2025-01-01T00:00:00',
    projectInchargeID: 1,
    active: 'Y',
    createdBy: 1,
    createdDt: '2025-01-01T00:00:00',

    cityName: 'Chennai',
    companyName: 'ABC Constructions',
    workTypeName: 'Building Work',
    projectInchargeName: 'John Doe',
    createdName: 'Admin',
  },
];
