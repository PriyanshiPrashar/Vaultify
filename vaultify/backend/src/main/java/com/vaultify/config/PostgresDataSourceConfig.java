package com.vaultify.config;

import com.vaultify.entity.postgres.FileRecord;
import com.zaxxer.hikari.HikariDataSource;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.boot.orm.jpa.EntityManagerFactoryBuilder;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.data.jpa.repository.config.EnableJpaRepositories;
import org.springframework.orm.jpa.JpaTransactionManager;
import org.springframework.orm.jpa.LocalContainerEntityManagerFactoryBean;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.boot.jdbc.DataSourceBuilder;

import javax.sql.DataSource;
import java.util.HashMap;
import java.util.Map;

/**
 * Secondary, independent datasource — PostgreSQL.
 * Holds ONLY file metadata (FileRecord). Never stores file bytes.
 * Completely separate DataSource / EntityManagerFactory / TransactionManager
 * from the MySQL primary datasource, as required by the dual-database design.
 */
@Configuration
@EnableJpaRepositories(
        basePackages = "com.vaultify.repository.postgres",
        entityManagerFactoryRef = "postgresEntityManagerFactory",
        transactionManagerRef = "postgresTransactionManager"
)
public class PostgresDataSourceConfig {



    @Bean(name = "postgresDataSource")
    @ConfigurationProperties(prefix = "app.datasource.postgres")
    public HikariDataSource postgresDataSource() {
        return DataSourceBuilder.create().type(HikariDataSource.class).build();
    }
    @Bean(name = "postgresEntityManagerFactory")
    public LocalContainerEntityManagerFactoryBean postgresEntityManagerFactory(
            EntityManagerFactoryBuilder builder,
            @Qualifier("postgresDataSource") DataSource dataSource) {

        Map<String, Object> jpaProperties = new HashMap<>();
        jpaProperties.put("hibernate.hbm2ddl.auto", "update");
//        jpaProperties.put("hibernate.dialect", "org.hibernate.dialect.PostgreSQLDialect");

        return builder
                .dataSource(dataSource)
                .packages(FileRecord.class)
                .properties(jpaProperties)
                .persistenceUnit("postgres")
                .build();
    }
    @Bean
    public CommandLineRunner postgresRunner(
            @Qualifier("postgresDataSource") HikariDataSource ds) {

        return args -> {
            System.out.println("================================");
            System.out.println("Postgres URL : " + ds.getJdbcUrl());
            System.out.println("Postgres User : " + ds.getUsername());
            System.out.println("================================");
        };
    }

    @Bean(name = "postgresTransactionManager")
    public PlatformTransactionManager postgresTransactionManager(
            @Qualifier("postgresEntityManagerFactory") LocalContainerEntityManagerFactoryBean emf) {
        return new JpaTransactionManager(emf.getObject());
    }
}
