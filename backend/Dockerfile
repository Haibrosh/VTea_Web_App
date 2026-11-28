# Stage 1: Build file JAR bằng JDK 25
FROM eclipse-temurin:25-jdk-alpine AS build
WORKDIR /app
COPY .mvn/ .mvn
COPY mvnw pom.xml ./
RUN sed -i 's/\r$//' mvnw && chmod +x mvnw
RUN ./mvnw dependency:go-offline -B
COPY src ./src
RUN ./mvnw clean package -DskipTests -B

# Stage 2: Chạy ứng dụng với JRE 25 nhẹ (tối ưu RAM cho Render Free 512MB)
FROM eclipse-temurin:25-jre-alpine
WORKDIR /app
COPY --from=build /app/target/vtea-0.0.1-SNAPSHOT.jar app.jar
EXPOSE 8080
ENTRYPOINT ["java", "-XX:MaxRAMPercentage=75.0", "-jar", "app.jar"]
