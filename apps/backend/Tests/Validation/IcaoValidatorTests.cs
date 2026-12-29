using chart_br.Validation;

namespace chart_br.Tests.Validation;

public class IcaoValidatorTests
{
    [Theory]
    [InlineData("sbgr", "SBGR")]
    [InlineData("  sbgl  ", "SBGL")]
    [InlineData("SBRJ", "SBRJ")]
    [InlineData(null, null)]
    public void Normalize_TrimsAndUppercasesInput(string? input, string? expected)
    {
        Assert.Equal(expected, IcaoValidator.Normalize(input));
    }

    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData("   ")]
    public void Validate_BlankIcao_ReturnsRequiredError(string? icaoCode)
    {
        var error = IcaoValidator.Validate(icaoCode);

        Assert.Equal("O código ICAO é obrigatório.", error);
    }

    [Theory]
    [InlineData("SBG")]
    [InlineData("SBGRR")]
    [InlineData("SB1R")]
    [InlineData("SB-R")]
    [InlineData("SBÃR")]
    public void Validate_NonFourAsciiLetters_ReturnsFormatError(string icaoCode)
    {
        var error = IcaoValidator.Validate(icaoCode);

        Assert.Equal("O código ICAO deve conter exatamente quatro letras.", error);
    }

    [Theory]
    [InlineData("SBGR")]
    [InlineData("sbgl")]
    public void Validate_FourAsciiLetters_ReturnsNull(string icaoCode)
    {
        Assert.Null(IcaoValidator.Validate(icaoCode));
    }
}
