**Summary**: Spring's core ideas — IoC / dependency injection, the bean lifecycle, configuration, scopes, and Spring Boot.

**Last updated**: 2026-12-25

---

A framework for building Java applications. With this you can:
-  Execute a Java method within a database transaction without directly dealing with transaction APIs
- Expose a local Java method as a remote procedure call using RESTful Web Service
- Convert a local Java method into a message handler for messaging system using Spring abstractions
# Advantage of Spring
- Predefined Templates: exception handling, connection management, and query execution
- Loose Coupling (Dependency Injection)
- Easy to Test
- Modularity: choose and use only the modules you need
## Inversion of Control
one of the key design principles of Spring: **Declare what you need, and let an external system handle the rest**
- Control Shift: Dependencies are managed externally rather than by the object itself
- Loose Coupling: Objects focus on their functionality not on creating or managing (Dependency injection)
# IoC Container
An inversion of Control (IoC) container manages the lifecycle of objects (beans), configuration and dependencies. The container ensures that beans are instantiated, wired, and configured properly without requiring developer to explicitly manage their lifecycle or dependencies .
- Responsible for:
	- Bean Management
	- Dependency Injection
	- Lifecycle Management
	- Configuration Handling
## How does IoC Container Work
### Application Setup Phase
Goal: Read Configuration
- Parse the configuration and scan classes for annotations
- Record a **bean definition** for each: class, scope, dependencies. No objects exist yet
### Application Startup Phase
Goal: Creates Beans
- Singletons are created at startup (eager) by default, so wiring errors show up immediately
- `@Lazy` beans wait until first use
- Prototype beans are created each time one is requested
### Bean Creation Phase
Goal: Manages Dependencies
- Spring finds a matching bean for each dependency (see [[#Bean Matching]]) and supplies it by constructor, setter or field (see [[#Injection method]])
### Initialization Phase and Shutdown Phase
Goal:  Handles the Lifecycle
- After injection: `@PostConstruct`, then `afterPropertiesSet()`
- On shutdown: `@PreDestroy`, then the configured destroy method. Not called for prototype beans, which Spring hands over and forgets
# BeanFactory vs. ApplicationContext
- initialization Strategy
	- BeanFactory: Lazy initialization
	- ApplicationContext: Eager initialization
- Enterprise Features
	- BeanFactory: Basic dependency injection
	- ApplicationContext: AOP, events, and internationalization
- Configuration Formats
	- BeanFactory: XML
	- ApplicationContext: More
- Use Cases
	- BeanFactory: lightweight or simple applications
	- ApplicationContext: industry standard
## Injection method
When Spring attempts to inject an object, it treats it like a regular object and requires an entry point for injection
### 3 primary methods of dependency injection
- Constructor Injection
- Setter Injection
- Field Injection
- **Default to constructor injection**: fields can be `final`, and the object can never exist without its dependencies
- Setter Injection is more flexible as it allows optional or late-bound dependencies
### Constructor Injection
- At object creation, dependencies are injected mandatorily
- All dependencies must be provided
- High Code Clarity; all dependencies are explicitly declared in constructor
- Use Case: Mandatory dependencies, especially when the class has core dependencies
### Setter Injection
- After object creation, injected via setter methods
- some dependencies can be optional
- Medium Code Clarity: dependencies are described through setter methods
- Use Case: Optional dependencies or scenarios where dependencies are dynamically replaced
### Field Injection
- After object creation, injected directly into fields
- some dependencies can be optional
- Code Clarity: dependencies are hidden in fields
- Use Case: Test classes. Avoid it elsewhere: fields cannot be `final`, and the class cannot be built in a plain unit test without reflection
## Circular Dependency
- occur when two or more beans are dependent on each other in a circular fashion
- With constructor injection the loop cannot be resolved: each bean needs the other to exist first, so startup fails with `BeanCurrentlyInCreationException`
- Setter injection can break the loop, but Spring advises against it, and Spring Boot prohibits circular references by default since 2.6
- Better fix: change the design so the loop disappears

**example of circular dependency**
```java
@Service
class SalesDept {
	private final CostSuppDept costSupp;
	SalesDept(CostSuppDept costSupp) { this.costSupp = costSupp; }

	void updateSalesStrategy() { apply(costSupp.getCustomerFeedback()); }
	String getOrderData() { return "orders"; }
	private void apply(String feedback) { }
}

@Service
class CostSuppDept {
	private final SalesDept sales;   // needs SalesDept, which needs CostSuppDept
	CostSuppDept(SalesDept sales) { this.sales = sales; }

	String getCustomerFeedback() { return "feedback"; }
	void prioritizeSupport() { prioritize(sales.getOrderData()); }
	private void prioritize(String orderData) { }
}
```
**resolution: introduce another class** that depends on both, so neither depends on the other
```java
@Service
class SalesDept {
	String getOrderData() { return "orders"; }
	void updateSalesStrategy(String feedback) { }
}

@Service
class CostSuppDept {
	String getCustomerFeedback() { return "feedback"; }
	void prioritizeSupport(String orderData) { }
}

@Service
class DeptCoordinator {
	private final SalesDept sales;
	private final CostSuppDept costSupp;
	DeptCoordinator(SalesDept sales, CostSuppDept costSupp) {
		this.sales = sales;
		this.costSupp = costSupp;
	}

	void updateSalesStrategy() { sales.updateSalesStrategy(costSupp.getCustomerFeedback()); }
	void prioritizeSupport() { costSupp.prioritizeSupport(sales.getOrderData()); }
}
```
# Annotation-Based Configuration
Bean definitions and dependency injections are written directly in the class.
- Core Annotation
	- @Component, @Service, @Repository, @Controller, 
	- @Configuration, @Bean -- defining configuration classes 
		- @Configuration indicates the class provides the configuration for Spring Beans
		- @Bean is used within the configuration class to define specific Beans and control their instantiation and initialization process
- Dependency Injection
	- @Autowired, @Qualifier
- Scanning Scope
	- @ComponentScan
# Bean Matching
- Default Matching Rules
	- Spring matches the required dependency by type
	- If multiple Beans match the type, Spring throws an exception, indicating it cannot decide which Bean to inject
- Resolution
	- @Primary: the default Bean with higher priority
	- @Qualifier: explicitly specify the name of the Bean to inject
# Spring Bean Scopes
Define how Bean instances are created and their visibility scope
- Singleton: a single bean definition to a single object instance for each Spring IoC container
- Prototype: Scopes a single bean definition to any number of object instances, a new one each time it is requested
- Request: each HTTP request has a bean
- Session: single bean for each HTTP session
- Application: single bean for each `ServletContext`
- WebSocket: single bean for each WebSocket session
# Spring Lifecycle
- @PostConstruct
	- Marks a method to be executed after dependency injection is complete, during the initialization phase
	- Commonly used to initialize resources or perform preprocessing logic
- @PreDestroy
	- Marks a method to be executed before the Spring container destroys the Bean
	- Commonly used to release resources or perform cleanup logic
# Spring Boot
Another layer of simplicity
- Automatic component scanning
- Server Configuration
- starter modules: spring-boot-starter
Scaffolding tool for Spring, which it simplifies configuration complexity, introduces out-of-the-box features, and provides convenient tools to help developers build production-grade application more quickly

**Pro**
- Developing Spring-based application is extremely simple
- No need to write template code, XML configuration, or redundant annotations
- Easy integration with other Spring features, such as Spring JDBC, Spring ORM, Spring AOP, and Spring Security
- Provides an embedded HTTP server
- Automatic component scanning
- Spring Boot comes with an embedded Tomcat
- Project Dependency Management
	- Starter Modules: spring-boot-starter
	- Automatic Version Compatibility: Spring Boot's official BOM

**mechanism**
- @EnableAutoConfiguration: Enables Spring Boot's auto-configuration mechanism
- @ComponentScan: Enables the scanning of @Component in the package where the application resides
- @Configuration: Allows registering additional beans in the context or importing other configuration classes
- @SpringBootApplication annotation is typically placed on the main class and implicitly defines a base "search package" to scan for specific components

- Auto-configuration looks at the JARs on the classpath and configures what they need, e.g. a web starter brings an embedded Tomcat
- It is non-invasive: define your own bean and the default backs off
- Turn off a specific one with `@SpringBootApplication(exclude = ...)`

## Related pages
- [[Error Handling & Validation]]
- [[OAuth 2.0]]
- [[Unit Testing]]
