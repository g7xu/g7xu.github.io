**Summary**: Why and how to test — unit / integration / acceptance testing, JUnit & Mockito, the GIVEN-WHEN-THEN structure, and TDD.

**Last updated**: 2026-12-25

---

Ways to check that code performs as expected

Three main types:
- Unit Testing: testing of individual behaviors on different functional groups within an application (JUnit + Mockito)
- Integration Testing: testing correct overall functionality of multiple functional groups interacting within an application
- User Acceptance Testing (UAT): verify the entire application including UI (Through UI)
# Why Testing
- Quality of Code: ensures existing logic is not broken by additional features as the application grows
- Documentation
- Test Driven Development: writing test cases before actual code, ensure the developer thinks thoroughly about business requirements and logic

# Perform testing
## Testing Scenarios
- Happy Path Test: normal test cases
- Exception Path Test Case: programs handle faulty scenarios
- Edge Case: inputs at the boundary, such as empty, zero, null or the maximum
## Write deterministic test cases
The test result should **not** change without a change in the code or test. Usual culprits: the current time, random values, test order, and network calls
## Test Naming Convention
- Package: Same as the source code
- Test Cases
	- GIVEN-WHEN-THEN structure
	- GIVEN: context of behavior
	- WHEN: the action that triggers it
	- THEN: the expected return
## Testing edge functions
- void return type
	- Checking input
	- Check exception
	- Verify the interactions with its dependencies ([[#Mockito]] `verify`)
- private method (Through public methods)
# JUnit Module
- testing framework widely used to perform unit testing on Java projects
- do not mix JUnit 4 and JUnit 5 annotations: `@Before` in 4 is `@BeforeEach` in 5
- Annotations
	- @ExtendWith: allow integration with additional modules
	- @Test: Marks a method as a test method for JUnit to execute
	- @DisplayName: Customize test case names in the report
	- @Disabled: Prevent execution of a test
- life cycle annotation
	- @BeforeAll: run once before all tests (static by default)
	- @BeforeEach: run before each test
	- @AfterEach: run after each test
	- @AfterAll: run once after all tests (static by default)
## Assertion
- Key to validate if the output from code is expected
- From JUnit 5, we can use lambdas in assertion
- JUnit 5 also introduced `assertAll()` that allows us to group assertions and report any failed assertions with a MultipleFailuresError
- assertThrows: assert the Exception for the `Exception Path Test Case`
- assertEquals: compares with `equals()`
- assertSame: compares with `==`, i.e. the same object
# Spring Testing with JUnit
- Dependency injection
- when testing
	- Controller - Make/Mock an API call to a certain endpoint
	- Service - Test business logic
	- Repository - Test data-related operations
- Spring Testing specific annotation
	- @ExtendWith(SpringExtension.class)
		- Connects JUnit 5 to the Spring test context; `@SpringBootTest` and the slice annotations already include it
	- @SpringBootTest
		- It creates ApplicationContext, which holds all the beans you need in the application
	- @AutoConfigureMockMvc
		- Provides MockMvc, which sends requests to controllers without starting a server
	- @WebMvcTest
		- Loads only the web layer, usually limited to one controller; its services must be mocked
# Mockito
Isolates components so they can be tested individually. We focus on testing one unit at a time

Mockito creates fake versions of a unit's dependencies, so their behavior is set by the test
- When testing the controller layer, mock the service: a failure then points at the controller

Mockito - Basic Annotations
- @Mock
	- It helps to create a Mock object, where we can stub/simulate the behavior of the object
- @Spy
	- It helps to create a Partial Mock object, where methods will be directly invoked unless those methods are stubbed
- @InjectMocks
	- It injects mock fields into the object that needs to be tested automatically

Stubbing: Configure the mock and define what to do when specific methods of the mock are called
```java
when(xxx.method()).thenReturn()
doReturn().when(xxx).method()
when().thenCallRealMethod()
when().thenThrow()
```

Verify
- Once a mock or spy has been used, we can verify that specific interactions took place
- syntax `verify(mock, VerificationMode)`

Testing in Repository
- verify our queries that retrieve, insert, update, and delete data
- call the database, but, without affecting the actual data
- Annotations
	- @DataJpaTest -- load only the JPA layer
	- @TestMethodOrder(MethodOrderer.OrderAnnotation.class) -- On the class, run test cases in `@Order` order
	- @ActiveProfiles -- Specify another profile that needs to be used during the test
	- @Order -- On the method level, define the order of test cases
	- @Rollback  -- Spring  will roll back all data changes
# Test Driven Development 
## Code Coverage
- Code coverage is a software metric used to measure how many lines of our code are executed during automated tests
- **JaCoCo** is a good tool to check it
- High coverage shows the code ran, not that the results were checked
## Test first
- create test case first
- write just enough code to make it pass
- clean up the code while the tests stay green
- move to the next failing test case

## Related pages
- [[Spring Framework]]
- [[Error Handling & Validation]]
