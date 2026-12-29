import { gql } from '@apollo/client';

// new edit: shared location fields, including the geocoded ones
const SITUATION_LOCATION_FIELDS = gql`
  fragment SituationLocationFields on Location {
    zip
    city
    state
    stateCode
    countryCode
    stateFips
    countyFips
    countyName
    latitude
    longitude
    precision
  }
`;

export const GET_USER = gql`
  query GetUser($id: ID!) {
    getUser(id: $id) {
      id
      email
      firstName
      phoneNumber
      role
      createdAt
      updatedAt
    }
  }
`;

export const UPDATE_USER = gql`
  mutation UpdateUser($id: ID!, $input: UpdateUserInput!) {
    updateUser(id: $id, input: $input) {
      id
      email
      firstName
      phoneNumber
      role
      createdAt
      updatedAt
    }
  }
`;

export const GET_USERS = gql`
  query GetUsers($limit: Int = 25, $offset: Int = 0) {
    getUsers(limit: $limit, offset: $offset) {
      id
      email
      firstName
      role
      createdAt
      updatedAt
    }
  }
`;

export const LOGIN = gql`
  mutation Login($email: String!, $password: String!) {
    login(email: $email, password: $password) {
      success
      token
      error
      user {
        id
        email
        firstName
        role
        createdAt
        updatedAt
      }
    }
  }
`;

export const CREATE_USER = gql`
  mutation CreateUser($input: CreateUserInput!) {
    createUser(input: $input) {
      success
      token
      error
      user {
        id
        email
        firstName
        role
        createdAt
        updatedAt
      }
    }
  }
`;

export const FORGOT_PASSWORD = gql`
  mutation ForgotPassword($email: String!) {
    forgotPassword(email: $email)
  }
`;

export const VALIDATE_RESET_TOKEN = gql`
  query ValidateResetToken($token: String!) {
    validateResetToken(token: $token)
  }
`;

export const RESET_PASSWORD_WITH_TOKEN = gql`
  mutation ResetPasswordWithToken($token: String!, $newPassword: String!) {
    resetPasswordWithToken(token: $token, newPassword: $newPassword)
  }
`;

// Recovery situation

export const CREATE_SITUATION = gql`
  mutation CreateSituation($input: CreateSituationInput!) {
    createSituation(input: $input) {
      id
      userId
      # CHANGED: uses the shared location fragment
      location {
        ...SituationLocationFields
      }
      timeline
      disaster
      helpTypes
      helpDetails
      insurance
      homeStatus
      primaryResidence
      household
      femaApplied
      createdAt
      updatedAt
    }
  }
  ${SITUATION_LOCATION_FIELDS}
`;

export const GET_SITUATIONS_BY_USER = gql`
  query GetSituationsByUser($userId: ID!) {
    getSituationsByUser(userId: $userId) {
      id
      userId
      # CHANGED: uses the shared location fragment
      location {
        ...SituationLocationFields
      }
      timeline
      disaster
      helpTypes
      helpDetails
      insurance
      homeStatus
      primaryResidence
      household
      femaApplied
      createdAt
      updatedAt
    }
  }
  ${SITUATION_LOCATION_FIELDS}
`;

export const UPDATE_SITUATION = gql`
  mutation UpdateSituation($id: ID!, $input: UpdateSituationInput!) {
    updateSituation(id: $id, input: $input) {
      id
      timeline
      disaster
      helpTypes
      helpDetails
      insurance
      homeStatus
      primaryResidence
      household
      femaApplied
      updatedAt
    }
  }
`;

// Recovery quiz: location, disasters, guest saves

const GEOCODE_FIELDS = gql`
  fragment GeocodeFields on GeocodeResult {
    matchedAddress
    zip
    city
    stateCode
    stateFips
    countyFips
    countyName
    latitude
    longitude
    precision
  }
`;

export const GEOCODE_ADDRESS = gql`
  query GeocodeAddress($address: String!) {
    geocodeAddress(address: $address) {
      ...GeocodeFields
    }
  }
  ${GEOCODE_FIELDS}
`;

export const GEOCODE_ZIP = gql`
  query GeocodeZip($zip: String!) {
    geocodeZip(zip: $zip) {
      ...GeocodeFields
    }
  }
  ${GEOCODE_FIELDS}
`;

export const GET_DISASTERS_FOR_LOCATION = gql`
  query GetDisastersForLocation($stateFips: String!, $countyFips: String!, $timeline: String) {
    getDisastersForLocation(stateFips: $stateFips, countyFips: $countyFips, timeline: $timeline) {
      id
      disasterNumber
      title
      incidentType
      declarationType
      incidentBeginDate
      declarationDate
      individualAssistance
    }
  }
`;

export const GET_MATCHING_RESOURCES = gql`
  query GetMatchingResources($guideType: GuideType!, $filters: JSON, $limit: Int = 100) {
    getMatchingResources(guideType: $guideType, filters: $filters, limit: $limit) {
      id
      slug
      resourceType
      title
      content
      tags
      sourceUrl
      lastChecked
      sectionGates
      guideType
    }
  }
`;

export const GET_RESOURCE_BY_SLUG = gql`
  query GetResourceBySlug($slug: String!) {
    getResourceBySlug(slug: $slug) {
      id
      slug
      resourceType
      title
      content
      guideType
      updatedAt
    }
  }
`;

const GUEST_SITUATION_FIELDS = gql`
  fragment GuestSituationFields on Situation {
    id
    userId
    location {
      ...SituationLocationFields
    }
    timeline
    disaster
    helpTypes
    helpDetails
    insurance
    homeStatus
    primaryResidence
    household
    femaApplied
    createdAt
    updatedAt
  }
  ${SITUATION_LOCATION_FIELDS}
`;

export const SAVE_GUEST_SITUATION = gql`
  mutation SaveGuestSituation($input: CreateSituationInput!, $guestToken: String) {
    saveGuestSituation(input: $input, guestToken: $guestToken) {
      guestToken
      situation {
        ...GuestSituationFields
      }
    }
  }
  ${GUEST_SITUATION_FIELDS}
`;

export const GET_GUEST_SITUATION = gql`
  query GetGuestSituation($guestToken: String!) {
    getGuestSituation(guestToken: $guestToken) {
      ...GuestSituationFields
    }
  }
  ${GUEST_SITUATION_FIELDS}
`;

export const CLAIM_GUEST_SITUATION = gql`
  mutation ClaimGuestSituation($guestToken: String!) {
    claimGuestSituation(guestToken: $guestToken) {
      id
    }
  }
`;

// Resource-locator map: nearby hospitals, shelters, etc. (OpenStreetMap)

export const FIND_NEARBY_RESOURCES = gql`
  query FindNearbyResources(
    $latitude: Float!
    $longitude: Float!
    $radiusMeters: Int
    $categories: [NearbyResourceCategory!]
    $limit: Int
  ) {
    findNearbyResources(
      latitude: $latitude
      longitude: $longitude
      radiusMeters: $radiusMeters
      categories: $categories
      limit: $limit
    ) {
      id
      category
      name
      latitude
      longitude
      distanceMeters
      address
      phone
      website
      openingHours
      hasEmergencyCare
    }
  }
`;
