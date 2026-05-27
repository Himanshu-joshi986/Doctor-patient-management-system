$ErrorActionPreference = "Stop"

$appContainer = "dpms-app"
$imageName = "himanshujoshi03/doctor-patient-management-system:latest"
$mysqlHost = "localhost"
$mysqlPort = 3306
$databaseName = "doctor_patient_db"
$mysqlUsername = if ($env:SPRING_DATASOURCE_USERNAME) { $env:SPRING_DATASOURCE_USERNAME } else { "root" }
$mysqlPassword = if ($env:SPRING_DATASOURCE_PASSWORD) { $env:SPRING_DATASOURCE_PASSWORD } else { "YOUR_MYSQL_PASSWORD" }
$jwtSecret = if ($env:APP_JWT_SECRET) { $env:APP_JWT_SECRET } else { "CHANGE_THIS_JWT_SECRET_BEFORE_RUNNING" }

if ($mysqlPassword -eq "YOUR_MYSQL_PASSWORD") {
    throw 'Set your real MySQL password first: $env:SPRING_DATASOURCE_PASSWORD="YOUR_MYSQL_PASSWORD"  (replace YOUR_MYSQL_PASSWORD with the real password only on your local machine)'
}

if ($jwtSecret -eq "CHANGE_THIS_JWT_SECRET_BEFORE_RUNNING") {
    throw 'Set a JWT secret first: $env:APP_JWT_SECRET="CHANGE_THIS_JWT_SECRET_BEFORE_RUNNING"  (replace the placeholder only on your local machine)'
}

$mysqlConnection = Test-NetConnection -ComputerName $mysqlHost -Port $mysqlPort -InformationLevel Quiet
if (-not $mysqlConnection) {
    throw "MySQL is not reachable at ${mysqlHost}:${mysqlPort}. Start MySQL first, then run this script again."
}

$existingAppContainer = docker ps -a --filter "name=^/${appContainer}$" --format "{{.Names}}"
if ($existingAppContainer -eq $appContainer) {
    docker rm -f $appContainer
}

docker pull $imageName

docker run --rm `
    --name $appContainer `
    -p 8080:8080 `
    -e SPRING_DATASOURCE_URL="jdbc:mysql://host.docker.internal:${mysqlPort}/${databaseName}?createDatabaseIfNotExist=true&allowPublicKeyRetrieval=true&useSSL=false&serverTimezone=UTC" `
    -e SPRING_DATASOURCE_USERNAME=$mysqlUsername `
    -e SPRING_DATASOURCE_PASSWORD=$mysqlPassword `
    -e APP_JWT_SECRET=$jwtSecret `
    $imageName
