# Doctor Patient Management System

Spring Boot 3 + JWT + Role Based Authentication + MySQL.

## Prerequisites
- Java 17
- Maven
- MySQL

## Database
Create the database:

```sql
CREATE DATABASE doctor_patient_db;
```

## Configure
Update [src/main/resources/application.properties](src/main/resources/application.properties) if your MySQL username or password differs.

## Run
```bash
mvn spring-boot:run
```

Open the integrated frontend at:

http://localhost:8080/

The UI supports JWT login, role-aware navigation, doctor management for ADMIN users, and patient viewing/management based on the authenticated role.

## Docker
Build and run the app with your existing MySQL running on `localhost:3306`:

```powershell
$env:SPRING_DATASOURCE_PASSWORD="YOUR_MYSQL_PASSWORD"
$env:APP_JWT_SECRET="CHANGE_THIS_JWT_SECRET_BEFORE_RUNNING"
docker compose up --build
```

Open:

http://localhost:8080/

View the same MySQL data from MySQL Workbench or another client:

```text
Host: localhost
Port: 3306
Database: doctor_patient_db
Username: root
Password: YOUR_MYSQL_PASSWORD
```

Docker runs only the Spring Boot app. MySQL is not created by Docker; the app connects to your existing MySQL through `host.docker.internal:3306`.

For local use, replace `YOUR_MYSQL_PASSWORD` and `CHANGE_THIS_JWT_SECRET_BEFORE_RUNNING` with your real values in the terminal only. Do not commit real passwords or JWT secrets.

If using `run-docker.ps1`, set the values before running:

```powershell
$env:SPRING_DATASOURCE_PASSWORD="YOUR_MYSQL_PASSWORD"
$env:APP_JWT_SECRET="CHANGE_THIS_JWT_SECRET_BEFORE_RUNNING"
.\run-docker.ps1
```

Stop containers:

```bash
docker compose down
```

Push to Docker Hub:

```bash
docker login
docker build -t YOUR_DOCKERHUB_USERNAME/doctor-patient-management-system:1.0 .
docker tag YOUR_DOCKERHUB_USERNAME/doctor-patient-management-system:1.0 YOUR_DOCKERHUB_USERNAME/doctor-patient-management-system:latest
docker push YOUR_DOCKERHUB_USERNAME/doctor-patient-management-system:1.0
docker push YOUR_DOCKERHUB_USERNAME/doctor-patient-management-system:latest
```

Run the pushed image with your existing MySQL database:

```bash
docker run -p 8080:8080 \
  -e SPRING_DATASOURCE_URL=jdbc:mysql://host.docker.internal:3306/doctor_patient_db?createDatabaseIfNotExist=true\&allowPublicKeyRetrieval=true\&useSSL=false\&serverTimezone=UTC \
  -e SPRING_DATASOURCE_USERNAME=root \
  -e SPRING_DATASOURCE_PASSWORD=YOUR_MYSQL_PASSWORD \
  -e APP_JWT_SECRET=CHANGE_THIS_JWT_SECRET_BEFORE_RUNNING \
  YOUR_DOCKERHUB_USERNAME/doctor-patient-management-system:latest
```

Run your pushed Docker Hub image:

```powershell
.\run-docker.ps1
```

The script runs only the app container and connects it to your existing MySQL on `localhost:3306`.

## Login
POST http://localhost:8080/api/auth/login

```json
{
  "username": "admin",
  "password": "admin123"
}
```

Response:
```json
{
  "token": "<jwt>",
  "role": "ADMIN"
}
```

## Roles
- ADMIN: manage doctors and patients
- DOCTOR: view patients (GET only)

## Doctor APIs (ADMIN)
GET http://localhost:8080/api/doctors

POST http://localhost:8080/api/doctors
```json
{
  "doctorName": "Dr Rahul",
  "specialization": "Cardiologist",
  "email": "rahul@gmail.com"
}
```

## Patient APIs
GET http://localhost:8080/api/patients

POST http://localhost:8080/api/patients (ADMIN only)
```json
{
  "patientName": "Amit",
  "age": 35,
  "disease": "Fever"
}
```

## Postman JWT Steps
1. Call the login API.
2. Copy the token from the response.
3. In Authorization, select Bearer Token and paste the token.
4. Call protected APIs.
