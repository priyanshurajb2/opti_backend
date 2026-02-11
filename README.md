# Node Backend - Fleet & Trip Management System

This is the Node.js backend for the Fleet and Trip Management application. It handles user authentication, company management, and orchestrates the creation of fleets and trips by integrating with an external Python optimization service.

## Prerequisites

1.  **Node.js**: Ensure Node.js is installed.
2.  **MongoDB**: Ensure you have a MongoDB connection string ready.
3.  **Python Optimizer**: This backend expects a Python optimization service running locally at `http://localhost:8000`. This service is responsible for processing uploaded Excel files and returning optimal trip schedules.

## Installation & Running

1.  Install dependencies:
    ```bash
    npm install
    ```

2.  Start the server in development mode:
    ```bash
    npm run dev
    ```
    The server typically runs on port `5000` (or as configured in `.env`).

## Key Features

*   **Excel Upload & Optimization**: Uploads a consolidated Excel file, sends it to the Python optimizer, and automatically creates Fleet and Trip records based on the optimizer's response.
*   **Trip Generation**: Automatically calculates start/end times and durations for trips, grouping assignments into logical trips.
*   **Role-Based Access**: Uses JWT authentication.

## API Documentation

### 1. Authentication
*   **POST** `/api/login` - User login.
*   **POST** `/api/login/signup` - User registration.
*   **GET** `/api/login/check-auth` - Validate current token.

### 2. File Upload & Optimization (Core)
*   **POST** `/api/upload/upload`
    *   **Description**: Uploads an Excel file (multipart/form-data) containing fleet data.
    *   **Process**:
        1.  Parses the Excel file.
        2.  Sends the file to the Python Optimizer (`http://localhost:8000/api/optimizer/upload`).
        3.  Creates **Fleet** records from the optimizer's response.
        4.  Creates **Trip** records based on the optimized assignments, grouping stops and calculating timings.

### 3. Companies
*   **GET** `/api/companies` - List all companies.
*   **GET** `/api/companies/:id` - Get company details.
*   **POST** `/api/companies/create` - Create a new company.

### 4. Employees
*   **GET** `/api/employees` - List all employees.
*   **GET** `/api/employees/:id` - Get employee details.
*   **POST** `/api/employees/create` - Add an employee.

### 5. Fleet / Roster
*   **GET** `/api/fleets` - List generated fleet data.
*   **POST** `/api/fleets/create` - Create fleet entry manually.

### 6. Vehicles
*   **GET** `/api/vehicles` - List all vehicles.
*   **POST** `/api/vehicles/create` - Add a vehicle manually.

### 7. Trips
*   **GET** `/api/trips` - Get all trips.
*   **GET** `/api/trips/:id` - Get specific trip details.
*   **POST** `/api/trips/create` - Create a trip manually.

## Data Flow Notes

*   **Trips** are generated with a logical grouping:
    *   One **Vehicle** -> Multiple **Trips** (identified by `trip` number from optimizer).
    *   Each Trip consists of multiple **Stops** (Assignments).
    *   The system automatically ensures the last stop is the office drop-off (if not explicitly assigned).
